/**
 * MioVid 直播发弹幕扩展：斗鱼直播 (懒加载隐藏 WebView，平时 0 开销)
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

  function hasDouyuLoginCookie(cookieHeader) {
    const c = parseCookieMap(cookieHeader);
    return Boolean(c.acf_auth || c.acf_jwt_token || c.dy_auth || c.acf_uid);
  }

  async function sendDanmaku(payload) {
    const roomId = trimStr(payload && payload.roomId);
    const text = trimStr(payload && (payload.content ?? payload.text ?? payload.msg));
    if (!roomId) raise("INVALID_ARGS", "roomId 不能为空", { field: "roomId" });
    if (!text) raise("INVALID_ARGS", "弹幕内容不能为空", { field: "content" });
    if (!/^[0-9A-Za-z_-]+$/.test(roomId)) raise("INVALID_ARGS", "roomId 格式无效", { roomId });

    if (!globalThis.Host || !Host.webview || typeof Host.webview.eval !== "function") {
      raise("UNSUPPORTED", "当前宿主版本不支持隐藏 WebView 弹幕发送", {});
    }

    const cookieHeader =
      Host.session && typeof Host.session.getCookieHeader === "function"
        ? String(Host.session.getCookieHeader() || "")
        : "";
    if (!hasDouyuLoginCookie(cookieHeader)) {
      raise("AUTH_REQUIRED", "请先登录斗鱼账号后再发送弹幕", { roomId });
    }

    const readyScript = `(function(){
      if (!/(^|\\.)douyu\\.com$/i.test(location.hostname)) return false;
      if (document.readyState === "loading") return false;
      var input = document.querySelector(".ChatSend-txt, textarea.ChatSend-txt, .layout-Player-chat textarea");
      var btn = document.querySelector(".ChatSend-button");
      return Boolean(input && btn);
    })()`;

    const textJson = JSON.stringify(text);
    const script = `
      const content = ${textJson};
      const input = document.querySelector(".ChatSend-txt, textarea.ChatSend-txt, .layout-Player-chat textarea");
      const btn = document.querySelector(".ChatSend-button");
      if (!input || !btn) {
        return { ok: false, authRequired: false, message: "未找到斗鱼聊天输入框或发送按钮" };
      }
      function isVisible(el) {
        if (!el) return false;
        const st = window.getComputedStyle(el);
        if (!st || st.display === "none" || st.visibility === "hidden" || Number(st.opacity) === 0) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      }
      function setVal(el, v) {
        try { el.focus(); } catch (_) {}
        if (el.tagName === "TEXTAREA" || el.tagName === "INPUT") {
          const proto = el.tagName === "TEXTAREA"
            ? window.HTMLTextAreaElement.prototype
            : window.HTMLInputElement.prototype;
          const setter = Object.getOwnPropertyDescriptor(proto, "value");
          if (setter && setter.set) setter.set.call(el, v); else el.value = v;
        } else {
          el.textContent = v;
        }
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      }
      function detectLogin() {
        const nodes = document.querySelectorAll('.PassportLogin, #loginbox, .login-container, iframe[src*="passport.douyu.com"]');
        for (let i = 0; i < nodes.length; i++) if (isVisible(nodes[i])) return true;
        return false;
      }
      function readNotice() {
        const nodes = document.querySelectorAll(".ChatSend-tips, .dy-Message, .Barrage-notice, .ChatSend-error");
        for (let i = 0; i < nodes.length; i++) {
          if (!isVisible(nodes[i])) continue;
          const t = String(nodes[i].textContent || "").replace(/\\s+/g, " ").trim();
          if (t) return t;
        }
        return "";
      }
      function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
      setVal(input, content);
      await sleep(120);
      btn.click();
      const started = Date.now();
      let lastNotice = "";
      while (Date.now() - started < 1800) {
        await sleep(150);
        if (detectLogin()) return { ok: false, authRequired: true, message: "斗鱼登录已失效，请重新登录后再发送弹幕" };
        const n = readNotice();
        if (n) {
          lastNotice = n;
          if (/登录|请先登/.test(n)) return { ok: false, authRequired: true, message: n };
          if (/禁言|频繁|太快|字数|上限|失败|等级|限制|违规/.test(n)) return { ok: false, authRequired: false, message: n };
        }
        if (Date.now() - started >= 450 && String(input.value || "").trim() === "") {
          return { ok: true };
        }
      }
      if (lastNotice) return { ok: false, authRequired: false, message: lastNotice };
      if (String(input.value || "").trim() === "") return { ok: true };
      return { ok: false, authRequired: false, message: "斗鱼弹幕发送未确认，请检查登录状态或房间发言限制" };
    `;

    const evalRes = await Host.webview.eval({
      url: `https://www.douyu.com/${encodeURIComponent(roomId)}`,
      authMode: "platform_cookie",
      cookieDomains: [".douyu.com", "douyu.com", "www.douyu.com", "passport.douyu.com"],
      muteMedia: true,
      readyScript,
      script,
      readyTimeoutMs: 25000,
      evalTimeoutMs: 12000,
      keepAliveMs: 90000
    });

    const out = evalRes && evalRes.value && typeof evalRes.value === "object" ? evalRes.value : null;
    if (!out) raise("UPSTREAM", "发送斗鱼弹幕未收到有效响应", { roomId });
    if (out.ok === true) return { ok: true, echo: { text } };
    if (out.authRequired === true) raise("AUTH_REQUIRED", out.message || "斗鱼登录已失效，请重新登录", { roomId });
    raise("UPSTREAM", out.message || "发送斗鱼弹幕失败", { roomId });
  }

  globalThis.MioVidLive = {
    apiVersion: 1,
    sendDanmaku
  };
})();
