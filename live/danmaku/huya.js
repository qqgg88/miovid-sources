/**
 * MioVid 直播发弹幕伴生扩展：虎牙直播 (MioVidLive / script_js)
 *
 * 特点：
 * 1. 通过 manifest `attach: { targetKind: "live", targets: ["huya"], provides: ["sendDanmaku", "auth"] }` 挂载到虎牙直播源。
 * 2. 原版虎牙插件未声明登录流程，本扩展同时提供 `auth` / `loginFlow` 兜底声明，支持网页登录与手动 Cookie。
 * 3. 依赖宿主按需懒加载隐藏 WebView (`Host.webview.eval`)：平时零内存/CPU 开销，首次发弹幕时才创建，
 *    自动静音并暂停画面视频，复用 90 秒后或退房/后台时自动销毁。
 * 4. 在 `https://www.huya.com/<roomId>` 同源页面操作真实聊天输入框与 `#msg_send_bt`，不自动重试以防重复发弹幕。
 */
(function () {
  "use strict";

  function raise(code, message, context) {
    const safeCtx = {};
    if (context && typeof context === "object") {
      for (const key of Object.keys(context)) {
        if (context[key] !== undefined && context[key] !== null) {
          safeCtx[key] = String(context[key]);
        }
      }
    }
    if (globalThis.Host && typeof Host.raise === "function") {
      Host.raise(code, message, safeCtx);
    }
    throw new Error(`[${code}] ${message}`);
  }

  function trimStr(value) {
    return value === undefined || value === null ? "" : String(value).trim();
  }

  function parseCookieMap(cookieHeader) {
    const map = Object.create(null);
    const parts = String(cookieHeader || "").split(";");
    for (const part of parts) {
      const idx = part.indexOf("=");
      if (idx <= 0) continue;
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      if (key) map[key] = val;
    }
    return map;
  }

  function hasHuyaLoginCookie(cookieHeader) {
    const cookies = parseCookieMap(cookieHeader);
    return Boolean(
      cookies.yyuid ||
        cookies.udb_uid ||
        cookies.udb_biztoken ||
        cookies.udb_oar ||
        cookies.u_id
    );
  }

  function buildReadyScript() {
    return `(function(){
      if (!/(^|\\.)huya\\.com$/i.test(location.hostname)) return false;
      if (document.readyState !== "complete") return false;
      var sendBtn = document.querySelector("#msg_send_bt");
      if (!sendBtn) return false;
      var input = document.querySelector(
        '#pub_msg_input, #J_RoomChatSpeaker textarea, #J_RoomChatSpeaker input[type="text"], #J_RoomChatSpeaker [contenteditable="true"], .chat-room__input textarea, .chat-room__input input[type="text"], .chat-room__input [contenteditable="true"]'
      );
      if (input) return sendBtn.classList.contains("btn-sendMsg-enable") || !sendBtn.disabled;
      var speaker = document.querySelector("#J_RoomChatSpeaker");
      if (speaker && /登录.{0,6}发弹幕/.test(speaker.textContent || "")) return true;
      return false;
    })()`;
  }

  function buildSendScript(text) {
    const textJson = JSON.stringify(text);
    return `
      const content = ${textJson};
      const sendBtn = document.querySelector("#msg_send_bt");
      const input = document.querySelector(
        '#pub_msg_input, #J_RoomChatSpeaker textarea, #J_RoomChatSpeaker input[type="text"], #J_RoomChatSpeaker [contenteditable="true"], .chat-room__input textarea, .chat-room__input input[type="text"], .chat-room__input [contenteditable="true"]'
      );
      if (!input) {
        const speaker = document.querySelector("#J_RoomChatSpeaker");
        if (speaker && /登录.{0,6}发弹幕/.test(speaker.textContent || "")) {
          return {
            ok: false,
            authRequired: true,
            message: "虎牙登录已失效，请重新登录后再发送弹幕"
          };
        }
      }
      if (!input || !sendBtn) {
        return {
          ok: false,
          authRequired: false,
          message: "未找到虎牙直播间聊天输入框或发送按钮"
        };
      }

      function isVisible(el) {
        if (!el) return false;
        const st = window.getComputedStyle(el);
        if (!st || st.display === "none" || st.visibility === "hidden" || Number(st.opacity) === 0) {
          return false;
        }
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      }

      function readInputValue(el) {
        if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
          return String(el.value || "");
        }
        return String(el.textContent || "");
      }

      function writeInputValue(el, val) {
        try { el.focus(); } catch (_) {}
        if (el.tagName === "TEXTAREA") {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value");
          if (setter && setter.set) setter.set.call(el, val);
          else el.value = val;
        } else if (el.tagName === "INPUT") {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value");
          if (setter && setter.set) setter.set.call(el, val);
          else el.value = val;
        } else {
          el.textContent = val;
        }
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      }

      function detectLoginDialog() {
        const nodes = document.querySelectorAll(
          '#UDBSdkLgn, .udb-login-box, iframe[src*="udblgn"], .login-dialog, #udb-login-box'
        );
        for (let i = 0; i < nodes.length; i++) {
          if (isVisible(nodes[i])) return true;
        }
        return false;
      }

      function readNoticeText() {
        const nodes = document.querySelectorAll(
          '#pubNoticMe p, .msg-send-tip, .chat-room__toast, .hy-toast, .chat-notice, .pub-msg-tip, .msg-tips, [class*="send-tip"], [class*="chat-tip"], [class*="error-tip"], .js-toast, .toast'
        );
        for (let i = 0; i < nodes.length; i++) {
          const el = nodes[i];
          if (!isVisible(el)) continue;
          const t = String(el.textContent || "").replace(/\\s+/g, " ").trim();
          if (!t || /超粉送礼/.test(t)) continue;
          return t;
        }
        return "";
      }

      function sleep(ms) {
        return new Promise((r) => setTimeout(r, ms));
      }

      // Give Huya chat WS / click listener a brief settle after page load on cold mount.
      await sleep(350);
      writeInputValue(input, content);
      await sleep(200);
      sendBtn.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
      sendBtn.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, cancelable: true }));
      sendBtn.click();

      const started = Date.now();
      const deadline = started + 2600;
      let lastNotice = "";
      let retriedEnter = false;
      while (Date.now() < deadline) {
        await sleep(150);
        if (detectLoginDialog()) {
          return {
            ok: false,
            authRequired: true,
            message: "虎牙登录已失效，请重新登录后再发送弹幕"
          };
        }
        const notice = readNoticeText();
        if (notice) {
          lastNotice = notice;
          if (/登录|请先登/.test(notice)) {
            return {
              ok: false,
              authRequired: true,
              message: notice
            };
          }
          if (/禁言|频繁|太快|字数|上限|失败|违规|等级|禁止|异常|不支持|绑定|手机|实名|关注/.test(notice)) {
            return {
              ok: false,
              authRequired: false,
              message: notice
            };
          }
        }
        if (Date.now() - started >= 400 && readInputValue(input).trim() === "") {
          return { ok: true, authRequired: false, message: "" };
        }
        if (!retriedEnter && Date.now() - started >= 1100 && readInputValue(input).trim() !== "") {
          retriedEnter = true;
          try { input.focus(); } catch (_) {}
          input.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Enter", code: "Enter", keyCode: 13, which: 13 }));
          input.dispatchEvent(new KeyboardEvent("keypress", { bubbles: true, cancelable: true, key: "Enter", code: "Enter", keyCode: 13, which: 13 }));
          input.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true, cancelable: true, key: "Enter", code: "Enter", keyCode: 13, which: 13 }));
        }
      }

      if (lastNotice) {
        return { ok: false, authRequired: false, message: lastNotice };
      }
      if (readInputValue(input).trim() === "") {
        return { ok: true, authRequired: false, message: "" };
      }
      return {
        ok: false,
        authRequired: false,
        message: "发送后输入框未清空 (btn=" + String(sendBtn.className || "") + ")，请确认账号已登录且当前房间允许发言"
      };
    `;
  }

  async function sendDanmaku(payload) {
    const roomId = trimStr(payload && payload.roomId);
    const text = trimStr(payload && (payload.content ?? payload.text ?? payload.msg));
    if (!roomId) raise("INVALID_ARGS", "roomId 不能为空", { field: "roomId" });
    if (!text) raise("INVALID_ARGS", "弹幕内容不能为空", { field: "content" });
    if (!/^[0-9A-Za-z_-]+$/.test(roomId)) {
      raise("INVALID_ARGS", "roomId 格式无效", { roomId });
    }

    if (!globalThis.Host || !Host.webview || typeof Host.webview.eval !== "function") {
      raise("UNSUPPORTED", "当前宿主版本不支持隐藏 WebView 弹幕发送", {});
    }

    const cookieHeader =
      Host.session && typeof Host.session.getCookieHeader === "function"
        ? String(Host.session.getCookieHeader() || "")
        : "";
    if (!hasHuyaLoginCookie(cookieHeader)) {
      raise("AUTH_REQUIRED", "请先登录虎牙账号后再发送弹幕", { roomId });
    }

    const evalRes = await Host.webview.eval({
      url: "https://www.huya.com/" + encodeURIComponent(roomId),
      authMode: "platform_cookie",
      cookieDomains: [".huya.com", "huya.com", "www.huya.com", "udblgn.huya.com"],
      muteMedia: true,
      readyScript: buildReadyScript(),
      script: buildSendScript(text),
      readyTimeoutMs: 25000,
      evalTimeoutMs: 12000,
      keepAliveMs: 90000
    });

    const out = evalRes && evalRes.value && typeof evalRes.value === "object" ? evalRes.value : null;
    if (!out) {
      raise("UPSTREAM", "发送虎牙弹幕未收到有效响应", { roomId });
    }

    if (out.ok === true) {
      return {
        ok: true,
        echo: {
          text
        }
      };
    }

    const detail = trimStr(out.message);
    if (out.authRequired === true) {
      raise("AUTH_REQUIRED", detail || "虎牙登录已失效，请重新登录后再发送弹幕", { roomId });
    }
    raise("UPSTREAM", detail || "发送虎牙弹幕失败", { roomId });
  }

  globalThis.MioVidLive = {
    apiVersion: 1,
    sendDanmaku
  };
})();
