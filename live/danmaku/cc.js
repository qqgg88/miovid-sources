/**
 * MioVid 直播发弹幕扩展：网易CC直播 (懒加载隐藏 WebView + auth/loginFlow 兜底)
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

  function hasCcLoginCookie(cookieHeader) {
    const c = parseCookieMap(cookieHeader);
    return Boolean(c.cc_uid || c.NTES_SESS || c.P_INFO || c.S_INFO || c.URS_TOKEN || c.sid || c.cc_sess);
  }

  async function sendDanmaku(payload) {
    const roomId = trimStr(payload && payload.roomId);
    const text = trimStr(payload && (payload.content ?? payload.text ?? payload.msg));
    if (!roomId) raise("INVALID_ARGS", "roomId 不能为空", { field: "roomId" });
    if (!text) raise("INVALID_ARGS", "弹幕内容不能为空", { field: "content" });

    if (!globalThis.Host || !Host.webview || typeof Host.webview.eval !== "function") {
      raise("UNSUPPORTED", "当前宿主版本不支持隐藏 WebView 弹幕发送", {});
    }

    const cookieHeader =
      Host.session && typeof Host.session.getCookieHeader === "function"
        ? String(Host.session.getCookieHeader() || "")
        : "";
    if (!hasCcLoginCookie(cookieHeader)) {
      raise("AUTH_REQUIRED", "请先登录网易CC账号后再发送弹幕", { roomId });
    }

    const readyScript = `(function(){
      if (!/(^|\\.)163\\.com$/i.test(location.hostname)) return false;
      if (document.readyState === "loading") return false;
      var input = document.querySelector('#chat-input, .chat-input textarea, textarea[placeholder*="弹幕"], input[placeholder*="弹幕"], [contenteditable="true"]');
      return Boolean(input);
    })()`;

    const textJson = JSON.stringify(text);
    const script = `
      const content = ${textJson};
      function isVisible(el) {
        if (!el) return false;
        const st = window.getComputedStyle(el);
        if (!st || st.display === "none" || st.visibility === "hidden" || Number(st.opacity) === 0) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      }
      const input = document.querySelector('#chat-input, .chat-input textarea, textarea[placeholder*="弹幕"], input[placeholder*="弹幕"], [contenteditable="true"]');
      const btn = document.querySelector('.chat-send-btn, .send-btn, [class*="send-btn"], [class*="sendBtn"]');
      if (!input) return { ok: false, authRequired: false, message: "未找到网易CC直播间弹幕输入框" };
      function writeVal(el, v) {
        try { el.focus(); } catch (_) {}
        if (el.tagName === "TEXTAREA") {
          const s = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value");
          if (s && s.set) s.set.call(el, v); else el.value = v;
        } else if (el.tagName === "INPUT") {
          const s = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value");
          if (s && s.set) s.set.call(el, v); else el.value = v;
        } else {
          el.textContent = v;
        }
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      }
      function readVal(el) {
        return (el.tagName === "TEXTAREA" || el.tagName === "INPUT") ? String(el.value || "") : String(el.textContent || "");
      }
      function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
      writeVal(input, content);
      await sleep(150);
      if (btn && isVisible(btn)) btn.click();
      else input.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Enter", keyCode: 13 }));
      const started = Date.now();
      while (Date.now() - started < 1800) {
        await sleep(150);
        const loginEl = document.querySelector('.login-dialog, [class*="login-modal"], iframe[src*="urs"], iframe[src*="login"]');
        if (loginEl && isVisible(loginEl)) return { ok: false, authRequired: true, message: "网易CC登录已失效，请重新登录" };
        if (Date.now() - started >= 450 && readVal(input).trim() === "") return { ok: true };
      }
      return readVal(input).trim() === "" ? { ok: true } : { ok: false, authRequired: false, message: "网易CC弹幕发送未确认，请检查登录状态" };
    `;

    const evalRes = await Host.webview.eval({
      url: `https://cc.163.com/${encodeURIComponent(roomId)}`,
      authMode: "platform_cookie",
      cookieDomains: [".163.com", "cc.163.com", "reg.163.com"],
      muteMedia: true,
      readyScript,
      script,
      readyTimeoutMs: 25000,
      evalTimeoutMs: 12000,
      keepAliveMs: 90000
    });

    const out = evalRes && evalRes.value && typeof evalRes.value === "object" ? evalRes.value : null;
    if (!out) raise("UPSTREAM", "发送网易CC弹幕未收到有效响应", { roomId });
    if (out.ok === true) return { ok: true, echo: { text } };
    if (out.authRequired === true) raise("AUTH_REQUIRED", out.message || "网易CC登录已失效", { roomId });
    raise("UPSTREAM", out.message || "发送网易CC弹幕失败", { roomId });
  }

  globalThis.MioVidLive = {
    apiVersion: 1,
    sendDanmaku
  };
})();
