/**
 * MioVid 直播发弹幕扩展：Twitch (纯 HTTP Helix API，无需 WebView)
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

  function parseJson(text) {
    try {
      return text ? JSON.parse(String(text)) : null;
    } catch (_) {
      return null;
    }
  }

  async function helixRequest(url, method, token, clientId, bodyObj) {
    const headers = {
      Authorization: `Bearer ${token}`,
      "Client-Id": clientId,
      Accept: "application/json"
    };
    const req = { url, method, headers, timeout: 15 };
    if (bodyObj !== undefined) {
      headers["Content-Type"] = "application/json";
      req.body = JSON.stringify(bodyObj);
    }
    const resp = await Host.http.request({ request: req });
    const status = Number((resp && resp.status) || 0);
    const data = parseJson(resp && resp.bodyText);
    return { status, data };
  }

  async function resolveSenderId(token, clientId, payload) {
    const fromPayload = trimStr(payload && payload.authUserId);
    if (fromPayload && /^\d+$/.test(fromPayload)) return fromPayload;
    const cacheKey = `tw_me:${token.slice(-10)}`;
    try {
      const cached = Host.cache && Host.cache.get(cacheKey);
      if (cached && typeof cached === "string") return cached;
    } catch (_) {}
    const me = await helixRequest("https://api.twitch.tv/helix/users", "GET", token, clientId);
    if (me.status === 401) {
      raise("AUTH_REQUIRED", "Twitch 登录已过期，请重新授权", { status: me.status });
    }
    const uid = me.data && Array.isArray(me.data.data) && me.data.data[0]
      ? trimStr(me.data.data[0].id)
      : "";
    if (!uid) {
      raise("AUTH_REQUIRED", "无法识别当前 Twitch 账号，请重新授权", { status: me.status });
    }
    try {
      if (Host.cache) Host.cache.set(cacheKey, uid, 600);
    } catch (_) {}
    return uid;
  }

  async function resolveBroadcasterId(roomId, token, clientId) {
    if (/^\d+$/.test(roomId)) return roomId;
    const login = roomId.toLowerCase();
    const cacheKey = `tw_bc:${login}`;
    try {
      const cached = Host.cache && Host.cache.get(cacheKey);
      if (cached && typeof cached === "string") return cached;
    } catch (_) {}
    const res = await helixRequest(
      `https://api.twitch.tv/helix/users?login=${encodeURIComponent(login)}`,
      "GET",
      token,
      clientId
    );
    if (res.status === 401) {
      raise("AUTH_REQUIRED", "Twitch 登录已过期，请重新授权", { status: res.status });
    }
    const bid = res.data && Array.isArray(res.data.data) && res.data.data[0]
      ? trimStr(res.data.data[0].id)
      : "";
    if (!bid) {
      raise("UPSTREAM", "未能解析 Twitch 主播 ID", { roomId });
    }
    try {
      if (Host.cache) Host.cache.set(cacheKey, bid, 1800);
    } catch (_) {}
    return bid;
  }

  async function sendDanmaku(payload) {
    const roomId = trimStr(payload && payload.roomId);
    const text = trimStr(payload && (payload.content ?? payload.text ?? payload.msg));
    if (!roomId) raise("INVALID_ARGS", "roomId 不能为空", { field: "roomId" });
    if (!text) raise("INVALID_ARGS", "弹幕内容不能为空", { field: "content" });

    const token = trimStr(payload && payload.apiToken);
    const clientId = trimStr(payload && payload.clientId);
    if (!token || !clientId) {
      raise("AUTH_REQUIRED", "请先使用 Twitch 授权登录后再发送聊天消息", { roomId });
    }

    const senderId = await resolveSenderId(token, clientId, payload);
    const broadcasterId = await resolveBroadcasterId(roomId, token, clientId);

    const res = await helixRequest(
      "https://api.twitch.tv/helix/chat/messages",
      "POST",
      token,
      clientId,
      {
        broadcaster_id: broadcasterId,
        sender_id: senderId,
        message: text
      }
    );

    if (res.status === 401) {
      raise("AUTH_REQUIRED", "Twitch 授权已过期，请重新登录", { status: res.status });
    }
    if (res.status === 403) {
      raise("AUTH_REQUIRED", "当前 Twitch 授权缺少 user:write:chat 发弹幕权限，请重新授权", {
        status: res.status
      });
    }
    if (res.status < 200 || res.status >= 300) {
      const msg = (res.data && res.data.message) || `发送 Twitch 聊天失败 (HTTP ${res.status})`;
      raise("UPSTREAM", msg, { status: res.status });
    }
    const item = res.data && Array.isArray(res.data.data) ? res.data.data[0] : null;
    if (item && item.is_sent === false) {
      const reason = item.drop_reason && item.drop_reason.message
        ? String(item.drop_reason.message)
        : "消息被频道规则拦截";
      raise("UPSTREAM", reason, { roomId });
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
