/**
 * MioVid 直播发弹幕扩展：快手直播 (优先纯 HTTP，风控拦截时自动回退懒加载隐藏 WebView)
 */
(function () {
  "use strict";

  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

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

  function parseJson(text) {
    try {
      return text ? JSON.parse(String(text)) : null;
    } catch (_) {
      return null;
    }
  }

  function hasKuaishouLoginCookie(cookieHeader) {
    const c = parseCookieMap(cookieHeader);
    return Boolean(c["kuaishou.live.web_st"] || c.userId || c.passToken);
  }

  async function trySendViaHttp(principal, text) {
    const detailResp = await Host.http.request({
      authMode: "platform_cookie",
      request: {
        url: `https://live.kuaishou.com/live_api/liveroom/livedetail?principalId=${encodeURIComponent(principal)}`,
        method: "GET",
        headers: {
          "User-Agent": UA,
          Referer: `https://live.kuaishou.com/u/${encodeURIComponent(principal)}`
        },
        timeout: 12
      }
    });
    const detailStatus = Number((detailResp && detailResp.status) || 0);
    const detailObj = parseJson(detailResp && detailResp.bodyText);
    const liveStreamId = detailObj && detailObj.data && detailObj.data.liveStream
      ? trimStr(detailObj.data.liveStream.id || detailObj.data.liveStream.liveStreamId)
      : "";
    if (!liveStreamId) {
      if (detailStatus === 401 || detailStatus === 403 || detailStatus === 429) {
        return { fallback: true, authRequired: false, message: `livedetail HTTP ${detailStatus}` };
      }
      return { fallback: true, authRequired: false, message: "未获取到 liveStreamId" };
    }

    const resp = await Host.http.request({
      authMode: "platform_cookie",
      request: {
        url: "https://live.kuaishou.com/live_api/liveroom/sendComment",
        method: "POST",
        headers: {
          "User-Agent": UA,
          Origin: "https://live.kuaishou.com",
          Referer: `https://live.kuaishou.com/u/${encodeURIComponent(principal)}`,
          "Content-Type": "application/json;charset=UTF-8"
        },
        body: JSON.stringify({
          liveStreamId,
          content: text,
          color: "#FFFFFF"
        }),
        timeout: 12
      }
    });
    const status = Number((resp && resp.status) || 0);
    const obj = parseJson(resp && resp.bodyText);
    const data = obj && obj.data && typeof obj.data === "object" ? obj.data : {};
    const result = data.result !== undefined ? Number(data.result) : Number(obj && obj.result);
    if (status === 200 && result === 1) {
      return { ok: true };
    }
    const msg = trimStr(data.error_msg || data.message || (obj && (obj.error_msg || obj.message)));
    if (result === 109 || result === 401 || /登录|失效/.test(msg)) {
      return { ok: false, authRequired: true, message: msg || "快手登录已失效，请重新登录" };
    }
    if (status === 403 || status === 429 || result === 2 || result === 400002 || /验证|频繁|captcha|risk/i.test(msg)) {
      return { fallback: true, message: msg || `HTTP ${status} result=${result}` };
    }
    return { fallback: true, message: msg || `HTTP ${status} result=${result}` };
  }

  async function sendViaWebView(principal, text) {
    if (!globalThis.Host || !Host.webview || typeof Host.webview.eval !== "function") {
      raise("UNSUPPORTED", "当前宿主版本不支持隐藏 WebView 弹幕发送", {});
    }
    const readyScript = `(function(){
      if (!/kuaishou\\.com$/i.test(location.hostname)) return false;
      if (document.readyState === "loading") return false;
      var input = document.querySelector('textarea.comment-textarea, input.comment-input, [class*="comment"] textarea, [class*="chat"] textarea, [contenteditable="true"]');
      return Boolean(input);
    })()`;
    const textJson = JSON.stringify(text);
    const script = `
      const content = ${textJson};
      const input = document.querySelector('textarea.comment-textarea, input.comment-input, [class*="comment"] textarea, [class*="chat"] textarea, [contenteditable="true"]');
      const sendBtn = document.querySelector('button.send-btn, [class*="send-btn"], [class*="sendBtn"], button[type="submit"]');
      if (!input) return { ok: false, authRequired: false, message: "未找到快手直播间弹幕输入框" };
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
      if (sendBtn) sendBtn.click();
      else input.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Enter", keyCode: 13 }));
      const started = Date.now();
      while (Date.now() - started < 1800) {
        await sleep(150);
        const loginEl = document.querySelector('[class*="login-modal"], [class*="loginModal"], iframe[src*="login"]');
        if (loginEl) {
          const r = loginEl.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) return { ok: false, authRequired: true, message: "快手登录已失效，请重新登录" };
        }
        if (Date.now() - started >= 450 && readVal(input).trim() === "") return { ok: true };
      }
      return readVal(input).trim() === "" ? { ok: true } : { ok: false, authRequired: false, message: "快手弹幕发送未确认，请检查登录状态或是否触发验证" };
    `;

    const evalRes = await Host.webview.eval({
      url: `https://live.kuaishou.com/u/${encodeURIComponent(principal)}`,
      authMode: "platform_cookie",
      cookieDomains: [".kuaishou.com", "kuaishou.com", "live.kuaishou.com"],
      muteMedia: true,
      readyScript,
      script,
      readyTimeoutMs: 25000,
      evalTimeoutMs: 12000,
      keepAliveMs: 90000
    });
    const out = evalRes && evalRes.value && typeof evalRes.value === "object" ? evalRes.value : null;
    if (out && out.ok === true) return { ok: true, echo: { text } };
    if (out && out.authRequired === true) raise("AUTH_REQUIRED", out.message || "快手登录已失效", { principal });
    raise("UPSTREAM", (out && out.message) || "发送快手弹幕失败", { principal });
  }

  async function sendDanmaku(payload) {
    const principal = trimStr((payload && payload.userId) || (payload && payload.roomId));
    const text = trimStr(payload && (payload.content ?? payload.text ?? payload.msg));
    if (!principal) raise("INVALID_ARGS", "roomId 不能为空", { field: "roomId" });
    if (!text) raise("INVALID_ARGS", "弹幕内容不能为空", { field: "content" });

    const cookieHeader =
      Host.session && typeof Host.session.getCookieHeader === "function"
        ? String(Host.session.getCookieHeader() || "")
        : "";
    if (!hasKuaishouLoginCookie(cookieHeader)) {
      raise("AUTH_REQUIRED", "请先登录快手账号后再发送弹幕", { roomId: principal });
    }

    const httpRes = await trySendViaHttp(principal, text);
    if (httpRes.ok) return { ok: true, echo: { text } };
    if (httpRes.authRequired) raise("AUTH_REQUIRED", httpRes.message, { roomId: principal });
    return await sendViaWebView(principal, text);
  }

  globalThis.MioVidLive = {
    apiVersion: 1,
    sendDanmaku
  };
})();
