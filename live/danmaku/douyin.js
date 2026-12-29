/**
 * MioVid 直播发弹幕伴生扩展：抖音直播 (MioVidLive / script_js)
 *
 * 特点：
 * 1. 通过 manifest `attach: { targetKind: "live", targets: ["douyin"], provides: ["sendDanmaku"] }` 挂载到已安装的抖音直播源。
 * 2. 依赖宿主按需懒加载隐藏 WebView (`Host.webview.eval`)：平时零内存/CPU 开销，首次发弹幕时才创建，
 *    自动静音并暂停画面视频，复用 90 秒后或退房/后台时自动销毁。
 * 3. 在 `https://live.douyin.com/<webRid>` 同源上下文等待 `window.bdms` 就绪后发起
 *    `GET /webcast/room/chat/` XHR（不自动重试，避免重复发送）。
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

  function hasDouyinLoginCookie(cookieHeader) {
    const cookies = parseCookieMap(cookieHeader);
    return Boolean(cookies.sessionid || cookies.sessionid_ss || cookies.sid_guard);
  }

  function buildReadyScript(webRid) {
    const ridJson = JSON.stringify(webRid);
    return `(function(){
      if (location.origin !== "https://live.douyin.com") return false;
      if (document.readyState === "loading") return false;
      if (typeof window.bdms !== "object" || window.bdms === null) return false;
      var rid = ${ridJson};
      var p = location.pathname.replace(/\\/+$/, "");
      return p === "/" + rid;
    })()`;
  }

  function buildSendScript(webRid, text) {
    const ridJson = JSON.stringify(webRid);
    const textJson = JSON.stringify(text);
    return `
      const webRid = ${ridJson};
      const content = ${textJson};

      function xhrGetJson(url, timeoutMs) {
        return new Promise((resolve) => {
          const xhr = new XMLHttpRequest();
          xhr.open("GET", url, true);
          xhr.withCredentials = true;
          xhr.timeout = timeoutMs || 8000;
          xhr.setRequestHeader("Content-Type", "application/json");
          xhr.onreadystatechange = function () {
            if (xhr.readyState !== 4) return;
            let parsed = null;
            try {
              parsed = xhr.responseText ? JSON.parse(xhr.responseText) : null;
            } catch (_) {
              parsed = null;
            }
            resolve({ httpStatus: xhr.status, parsed, raw: String(xhr.responseText || "").slice(0, 300) });
          };
          xhr.ontimeout = function () {
            resolve({ httpStatus: 0, parsed: null, raw: "timeout" });
          };
          xhr.onerror = function () {
            resolve({ httpStatus: 0, parsed: null, raw: "error" });
          };
          xhr.send();
        });
      }

      async function resolveRoomId() {
        const cache = (window.__miovidDouyinRoomIds = window.__miovidDouyinRoomIds || {});
        if (cache[webRid] && /^\\d{15,}$/.test(cache[webRid])) return cache[webRid];

        // 1. Primary: official same-origin web/enter API (fast, immune to HTML/RSC format changes).
        try {
          const enterParams = new URLSearchParams({
            aid: "6383",
            app_name: "douyin_web",
            live_id: "1",
            device_platform: "web",
            language: navigator.language || "zh-CN",
            enter_from: "page_refresh",
            cookie_enabled: String(Boolean(navigator.cookieEnabled)),
            screen_width: String((window.screen && window.screen.width) || 1920),
            screen_height: String((window.screen && window.screen.height) || 1080),
            browser_language: navigator.language || "zh-CN",
            browser_platform: navigator.platform || "Win32",
            web_rid: webRid
          });
          const enterRes = await xhrGetJson("https://live.douyin.com/webcast/room/web/enter/?" + enterParams.toString(), 6000);
          const list = enterRes.parsed && enterRes.parsed.data && Array.isArray(enterRes.parsed.data.data)
            ? enterRes.parsed.data.data
            : null;
          const idStr = list && list[0] && list[0].id_str ? String(list[0].id_str) : "";
          if (/^\\d{15,}$/.test(idStr)) {
            cache[webRid] = idStr;
            return idStr;
          }
        } catch (_) {}

        // 2. Fallback: HTML-entity / JSON escaped roomId in rendered document.
        try {
          const html = document.documentElement ? document.documentElement.innerHTML : "";
          const m = html.match(/(?:&quot;|\\\\?"|")(?:roomId|room_id)(?:&quot;|\\\\?"|")\\s*:\\s*(?:&quot;|\\\\?"|")(\\d{15,})(?:&quot;|\\\\?"|")/);
          if (m && m[1]) {
            cache[webRid] = m[1];
            return m[1];
          }
        } catch (_) {}

        if (/^\\d{15,}$/.test(webRid)) return webRid;
        return "";
      }

      const numericRoomId = await resolveRoomId();
      if (!numericRoomId) {
        return {
          httpStatus: 0,
          statusCode: -1,
          message: "未能在抖音直播间页面解析到 room_id",
          prompts: ""
        };
      }

      const params = new URLSearchParams({
        aid: "6383",
        app_name: "douyin_web",
        live_id: "1",
        device_platform: "web",
        language: navigator.language || "zh-CN",
        enter_from: "page_refresh",
        cookie_enabled: String(Boolean(navigator.cookieEnabled)),
        screen_width: String((window.screen && window.screen.width) || 1920),
        screen_height: String((window.screen && window.screen.height) || 1080),
        browser_language: navigator.language || "zh-CN",
        browser_platform: navigator.platform || "Win32",
        room_id: numericRoomId,
        content: content,
        type: "0"
      });

      const url = "https://live.douyin.com/webcast/room/chat/?" + params.toString();
      const chatRes = await xhrGetJson(url, 8000);
      const parsed = chatRes.parsed;
      const data = parsed && typeof parsed === "object" && parsed.data && typeof parsed.data === "object"
        ? parsed.data
        : {};
      const rawCode = parsed && parsed.status_code !== undefined
        ? Number(parsed.status_code)
        : (chatRes.httpStatus === 200 ? -2 : -1);
      if (chatRes.httpStatus === 0 && chatRes.raw === "timeout") {
        return { httpStatus: 0, statusCode: -3, message: "发送请求超时", prompts: "" };
      }
      if (chatRes.httpStatus === 0 && chatRes.raw === "error") {
        return { httpStatus: 0, statusCode: -4, message: "网络请求失败", prompts: "" };
      }
      return {
        httpStatus: chatRes.httpStatus,
        statusCode: Number.isFinite(rawCode) ? rawCode : -1,
        message: String(data.message || (parsed && parsed.message) || ""),
        prompts: String(data.prompts || (parsed && parsed.prompts) || ""),
        raw: chatRes.raw
      };
    `;
  }

  async function sendDanmaku(payload) {
    const webRid = trimStr(payload && payload.roomId);
    const text = trimStr(payload && (payload.content ?? payload.text ?? payload.msg));
    if (!webRid) raise("INVALID_ARGS", "roomId 不能为空", { field: "roomId" });
    if (!text) raise("INVALID_ARGS", "弹幕内容不能为空", { field: "content" });
    if (!/^[0-9A-Za-z_-]+$/.test(webRid)) {
      raise("INVALID_ARGS", "roomId 格式无效", { roomId: webRid });
    }

    if (!globalThis.Host || !Host.webview || typeof Host.webview.eval !== "function") {
      raise("UNSUPPORTED", "当前宿主版本不支持隐藏 WebView 弹幕发送", {});
    }

    const cookieHeader =
      Host.session && typeof Host.session.getCookieHeader === "function"
        ? String(Host.session.getCookieHeader() || "")
        : "";
    if (!hasDouyinLoginCookie(cookieHeader)) {
      raise("AUTH_REQUIRED", "请先登录抖音账号后再发送弹幕", { roomId: webRid });
    }

    const evalRes = await Host.webview.eval({
      url: "https://live.douyin.com/" + encodeURIComponent(webRid),
      authMode: "platform_cookie",
      cookieDomains: [".douyin.com", "douyin.com", "live.douyin.com", "www.douyin.com"],
      muteMedia: true,
      readyScript: buildReadyScript(webRid),
      script: buildSendScript(webRid, text),
      readyTimeoutMs: 25000,
      evalTimeoutMs: 12000,
      keepAliveMs: 90000
    });

    const out = evalRes && evalRes.value && typeof evalRes.value === "object" ? evalRes.value : null;
    if (!out) {
      raise("UPSTREAM", "发送弹幕未收到有效响应", { roomId: webRid });
    }

    const statusCode = Number(out.statusCode);
    const detail = trimStr(out.prompts) || trimStr(out.message);
    if (statusCode === 0) {
      return {
        ok: true,
        echo: {
          text
        }
      };
    }

    const lower = detail.toLowerCase();
    if (
      statusCode === 8 ||
      statusCode === 10008 ||
      statusCode === 10009 ||
      detail.includes("登录") ||
      lower.includes("login")
    ) {
      raise("AUTH_REQUIRED", detail || "抖音登录已失效，请重新登录后再发送弹幕", {
        code: statusCode
      });
    }

    raise("UPSTREAM", detail || `发送弹幕失败 (code=${statusCode})`, {
      code: statusCode,
      httpStatus: out.httpStatus
    });
  }

  globalThis.MioVidLive = {
    apiVersion: 1,
    sendDanmaku
  };
})();
