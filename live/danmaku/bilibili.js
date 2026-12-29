/**
 * MioVid 直播发弹幕扩展：哔哩哔哩直播 (纯 HTTP，无需 WebView)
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

  async function resolveRealRoomId(roomId) {
    const cacheKey = `bili_real_rid:${roomId}`;
    try {
      const cached = Host.cache && Host.cache.get(cacheKey);
      if (cached && typeof cached === "string") return cached;
    } catch (_) {}

    try {
      const resp = await Host.http.request({
        authMode: "platform_cookie",
        request: {
          url: `https://api.live.bilibili.com/room/v1/Room/room_init?id=${encodeURIComponent(roomId)}`,
          method: "GET",
          headers: { "User-Agent": UA, Referer: `https://live.bilibili.com/${roomId}` },
          timeout: 10
        }
      });
      const obj = parseJson(resp && resp.bodyText);
      const realId = obj && obj.code === 0 && obj.data && obj.data.room_id
        ? String(obj.data.room_id)
        : roomId;
      try {
        if (Host.cache && realId) Host.cache.set(cacheKey, realId, 600);
      } catch (_) {}
      return realId;
    } catch (_) {
      return roomId;
    }
  }

  async function sendDanmaku(payload) {
    const roomId = trimStr(payload && payload.roomId);
    const text = trimStr(payload && (payload.content ?? payload.text ?? payload.msg));
    if (!roomId) raise("INVALID_ARGS", "roomId 不能为空", { field: "roomId" });
    if (!text) raise("INVALID_ARGS", "弹幕内容不能为空", { field: "content" });

    const cookieHeader =
      Host.session && typeof Host.session.getCookieHeader === "function"
        ? String(Host.session.getCookieHeader() || "")
        : "";
    const cookies = parseCookieMap(cookieHeader);
    if (!cookies.SESSDATA || !cookies.bili_jct) {
      raise("AUTH_REQUIRED", "请先登录 B 站账号后再发送弹幕", { roomId });
    }

    const realRoomId = await resolveRealRoomId(roomId);
    const form = [
      "bubble=0",
      `msg=${encodeURIComponent(text)}`,
      "color=16777215",
      "mode=1",
      "fontsize=25",
      `rnd=${Math.floor(Date.now() / 1000)}`,
      `roomid=${encodeURIComponent(realRoomId)}`,
      `csrf=${encodeURIComponent(cookies.bili_jct)}`,
      `csrf_token=${encodeURIComponent(cookies.bili_jct)}`
    ].join("&");

    const resp = await Host.http.request({
      authMode: "platform_cookie",
      request: {
        url: "https://api.live.bilibili.com/msg/send",
        method: "POST",
        headers: {
          "User-Agent": UA,
          Referer: `https://live.bilibili.com/${realRoomId}`,
          Origin: "https://live.bilibili.com",
          "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8"
        },
        body: form,
        timeout: 15
      }
    });

    const obj = parseJson(resp && resp.bodyText);
    if (!obj || typeof obj !== "object") {
      raise("PARSE", "发送弹幕响应解析失败", { roomId: realRoomId });
    }
    const code = Number(obj.code);
    if (code === -101 || code === -111) {
      raise("AUTH_REQUIRED", obj.message || "B 站登录已失效，请重新登录后再发送弹幕", { code });
    }
    if (code !== 0) {
      raise("UPSTREAM", obj.message || obj.msg || `发送弹幕失败 (code=${code})`, { code });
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
