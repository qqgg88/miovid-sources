/**
 * MioVid 直播发弹幕扩展：YouTube Live (纯 HTTP InnerTube SAPISIDHASH，无需 WebView)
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

  function buildSapisidAuthHeader(sapisid) {
    const ts = Math.floor(Date.now() / 1000);
    const input = `${ts} ${sapisid} https://www.youtube.com`;
    const hash = Host.crypto.sha1(input);
    return `SAPISIDHASH ${ts}_${hash}`;
  }

  async function fetchChatContext(videoId) {
    const cacheKey = `yt_chat_ctx:${videoId}`;
    try {
      const cached = Host.cache && Host.cache.get(cacheKey);
      if (cached && cached.apiKey && cached.sendParams) return cached;
    } catch (_) {}

    const resp = await Host.http.request({
      authMode: "platform_cookie",
      request: {
        url: `https://www.youtube.com/live_chat?is_popout=1&v=${encodeURIComponent(videoId)}`,
        method: "GET",
        headers: {
          "User-Agent": UA,
          "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
          Referer: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`
        },
        timeout: 15
      }
    });
    const html = String((resp && resp.bodyText) || "");
    const keyMatch = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/);
    const verMatch = html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/);
    const paramsMatch = html.match(/"sendLiveChatMessageEndpoint":\{"params":"([^"]+)"/);
    const visitorMatch = html.match(/"VISITOR_DATA":"([^"]+)"/);

    if (!keyMatch || !keyMatch[1]) {
      raise("UPSTREAM", "未能获取 YouTube 聊天室配置（可能未开启聊天或网络受限）", { videoId });
    }
    if (!paramsMatch || !paramsMatch[1]) {
      raise("AUTH_REQUIRED", "未检测到 YouTube 发言权限，请确认已登录且频道允许发言", { videoId });
    }
    const ctx = {
      apiKey: keyMatch[1],
      clientVersion: (verMatch && verMatch[1]) || "2.20250101.00.00",
      sendParams: paramsMatch[1],
      visitorData: (visitorMatch && visitorMatch[1]) || ""
    };
    try {
      if (Host.cache) Host.cache.set(cacheKey, ctx, 180);
    } catch (_) {}
    return ctx;
  }

  async function sendDanmaku(payload) {
    const videoId = trimStr(payload && payload.roomId);
    const text = trimStr(payload && (payload.content ?? payload.text ?? payload.msg));
    if (!videoId) raise("INVALID_ARGS", "roomId 不能为空", { field: "roomId" });
    if (!text) raise("INVALID_ARGS", "弹幕内容不能为空", { field: "content" });

    const cookieHeader =
      Host.session && typeof Host.session.getCookieHeader === "function"
        ? String(Host.session.getCookieHeader() || "")
        : "";
    const cookies = parseCookieMap(cookieHeader);
    const sapisid = cookies.SAPISID || cookies["__Secure-3PAPISID"] || cookies["__Secure-1PAPISID"];
    if (!sapisid) {
      raise("AUTH_REQUIRED", "请先登录 YouTube / Google 账号后再发送弹幕", { roomId: videoId });
    }

    const chatCtx = await fetchChatContext(videoId);
    const headers = {
      "User-Agent": UA,
      "Content-Type": "application/json",
      Origin: "https://www.youtube.com",
      "X-Origin": "https://www.youtube.com",
      Referer: `https://www.youtube.com/live_chat?is_popout=1&v=${encodeURIComponent(videoId)}`,
      Authorization: buildSapisidAuthHeader(sapisid)
    };
    if (chatCtx.visitorData) headers["X-Goog-Visitor-Id"] = chatCtx.visitorData;

    const body = {
      context: {
        client: {
          clientName: "WEB",
          clientVersion: chatCtx.clientVersion,
          hl: "zh-CN",
          gl: "US"
        }
      },
      params: chatCtx.sendParams,
      richMessage: {
        textSegments: [{ text }]
      },
      clientMessageId: `miovid_${Date.now()}_${Math.floor(Math.random() * 100000)}`
    };

    const resp = await Host.http.request({
      authMode: "platform_cookie",
      request: {
        url: `https://www.youtube.com/youtubei/v1/live_chat/send_message?key=${encodeURIComponent(chatCtx.apiKey)}`,
        method: "POST",
        headers,
        body: JSON.stringify(body),
        timeout: 15
      }
    });

    const status = Number((resp && resp.status) || 0);
    const obj = parseJson(resp && resp.bodyText);
    if (status === 401 || status === 403) {
      raise("AUTH_REQUIRED", "YouTube 登录态已失效或无发言权限，请重新登录", { status });
    }
    if (status < 200 || status >= 300) {
      const errMsg = obj && obj.error && obj.error.message ? obj.error.message : `发送 YouTube 弹幕失败 (HTTP ${status})`;
      raise("UPSTREAM", errMsg, { status });
    }
    if (obj && obj.error && obj.error.message) {
      raise("UPSTREAM", obj.error.message, { videoId });
    }
    return {
      ok: true,
      echo: { text }
    };
  }

  globalThis.MioVidLive = {
    apiVersion: 1,
    sendDanmaku
  };
})();
