// MioVid Video Community Extension: Bilibili (QuickJS Sandbox)
// Shares login session automatically with live platform slot `platform:bilibili`.
(function () {
  const UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  const REFERER = "https://www.bilibili.com/";
  const ORIGIN = "https://www.bilibili.com";
  const SHARED_SLOT = "platform:bilibili";
  const BUVID_CACHE_KEY = "bili_comm:buvid_fp";
  const WBI_CACHE_KEY = "bili_comm:wbi_keys";
  const NAV_CACHE_KEY = "bili_comm:nav_user";
  const WBI_CACHE_TTL_SEC = 21600;
  const BUVID_CACHE_TTL_SEC = 86400;
  const AUTHOR_META_TTL_SEC = 300;
  const FAV_FOLDERS_TTL_SEC = 180;
  const SPACE_DM_PARAMS = {
    dm_img_list: "[]",
    dm_img_str: "V2ViR0wgMS4wIChPcGVuR0wgRVMgMi4wIENocm9taXVtKQ",
    dm_cover_img_str:
      "QU5HTEUgKEdvb2dsZSwgVnVsa2FuIDEuMy4wIChTd2lmdFNoYWRlciBEZXZpY2UgKFN1Ynplcm8pICgweDAwMDBDMERFKSwgU3dpZnRTaGFkZXIgZHJpdmVyKUdvb2dsZSBJbmMuIChHb29nbGUp",
    dm_img_inter: '{"ds":[],"wh":[0,0,0],"of":[0,0,0]}',
  };

  const MIXIN_KEY_ENC_TAB = [
    46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35,
    27, 43, 5, 49, 33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13,
    37, 48, 7, 16, 24, 55, 40, 61, 26, 17, 0, 1, 60, 51, 30, 4,
    22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11, 36, 20, 34, 44, 52,
  ];

  const QN_MAP = {
    127: { label: "8K", quality: 4320 },
    126: { label: "杜比视界", quality: 2160 },
    125: { label: "HDR", quality: 2160 },
    120: { label: "4K", quality: 2160 },
    116: { label: "1080P60", quality: 1080 },
    112: { label: "1080P+", quality: 1080 },
    80: { label: "1080P", quality: 1080 },
    74: { label: "720P60", quality: 720 },
    64: { label: "720P", quality: 720 },
    32: { label: "480P", quality: 480 },
    16: { label: "360P", quality: 360 },
  };

  const CODEC_MAP = { 12: "hevc", 7: "avc", 13: "av1" };

  const POPULAR_SUB_TABS = [
    { id: "hot", name: "综合热门" },
    { id: "weekly", name: "每周必看" },
    { id: "precious", name: "入站必刷" },
    { id: "rank:0", name: "全站排行" },
    { id: "rank:1", name: "动画排行" },
    { id: "rank:4", name: "游戏排行" },
    { id: "rank:188", name: "科技排行" },
    { id: "rank:3", name: "音乐排行" },
  ];

  const BANGUMI_SUB_TABS = [
    { id: "1", name: "番剧" },
    { id: "4", name: "国创" },
    { id: "2", name: "电影" },
    { id: "3", name: "纪录片" },
    { id: "5", name: "电视剧" },
    { id: "7", name: "综艺" },
    { id: "timeline", name: "新番时间表" },
  ];

  const PARTITION_SUB_TABS = [
    { id: "1", name: "动画", children: [{ id: "1", name: "全部" }, { id: "24", name: "MAD·AMV" }, { id: "25", name: "MMD·3D" }, { id: "47", name: "短片·手书" }, { id: "27", name: "综合" }] },
    { id: "13", name: "番剧", children: [{ id: "13", name: "全部" }, { id: "32", name: "完结动画" }, { id: "33", name: "连载动画" }, { id: "51", name: "资讯" }, { id: "152", name: "官方延伸" }] },
    { id: "167", name: "国创", children: [{ id: "167", name: "全部" }, { id: "153", name: "国产动画" }, { id: "168", name: "国产原创" }, { id: "169", name: "布袋戏" }] },
    { id: "3", name: "音乐", children: [{ id: "3", name: "全部" }, { id: "28", name: "原创音乐" }, { id: "31", name: "翻唱" }, { id: "30", name: "VOCALOID" }, { id: "59", name: "演奏" }, { id: "193", name: "MV" }] },
    { id: "129", name: "舞蹈", children: [{ id: "129", name: "全部" }, { id: "20", name: "宅舞" }, { id: "154", name: "舞蹈综合" }, { id: "156", name: "舞蹈教程" }, { id: "198", name: "街舞" }] },
    { id: "4", name: "游戏", children: [{ id: "4", name: "全部" }, { id: "17", name: "单机游戏" }, { id: "171", name: "电子竞技" }, { id: "172", name: "手机游戏" }, { id: "65", name: "网络游戏" }, { id: "121", name: "GMV" }] },
    { id: "36", name: "知识", children: [{ id: "36", name: "全部" }, { id: "201", name: "科学科普" }, { id: "124", name: "社科·法律·心理" }, { id: "228", name: "人文历史" }, { id: "207", name: "财经商业" }, { id: "208", name: "校园学习" }] },
    { id: "188", name: "科技", children: [{ id: "188", name: "全部" }, { id: "95", name: "数码" }, { id: "230", name: "软件应用" }, { id: "231", name: "计算机技术" }, { id: "232", name: "科工机械" }] },
    { id: "234", name: "运动", children: [{ id: "234", name: "全部" }, { id: "235", name: "篮球" }, { id: "249", name: "足球" }, { id: "164", name: "健身" }, { id: "236", name: "竞技体育" }] },
    { id: "223", name: "汽车", children: [{ id: "223", name: "全部" }, { id: "258", name: "汽车生活" }, { id: "245", name: "赛车" }, { id: "246", name: "改装玩车" }, { id: "247", name: "新能源车" }] },
    { id: "160", name: "生活", children: [{ id: "160", name: "全部" }, { id: "138", name: "搞笑" }, { id: "250", name: "出行" }, { id: "251", name: "三农" }, { id: "239", name: "家居房产" }, { id: "21", name: "日常" }] },
    { id: "211", name: "美食", children: [{ id: "211", name: "全部" }, { id: "76", name: "美食制作" }, { id: "212", name: "美食侦探" }, { id: "213", name: "美食测评" }, { id: "214", name: "田园美食" }] },
    { id: "217", name: "动物", children: [{ id: "217", name: "全部" }, { id: "218", name: "喵星人" }, { id: "219", name: "汪星人" }, { id: "221", name: "野生动物" }] },
    { id: "119", name: "鬼畜", children: [{ id: "119", name: "全部" }, { id: "22", name: "鬼畜调教" }, { id: "26", name: "音MAD" }, { id: "126", name: "人力VOCALOID" }, { id: "216", name: "鬼畜剧场" }] },
    { id: "155", name: "时尚美妆", children: [{ id: "155", name: "全部" }, { id: "157", name: "美妆护肤" }, { id: "252", name: "仿妆cos" }, { id: "158", name: "穿搭" }] },
    { id: "5", name: "娱乐", children: [{ id: "5", name: "全部" }, { id: "71", name: "综艺" }, { id: "241", name: "娱乐杂谈" }, { id: "242", name: "粉丝创作" }, { id: "137", name: "明星综合" }] },
    { id: "181", name: "影视", children: [{ id: "181", name: "全部" }, { id: "182", name: "影视杂谈" }, { id: "183", name: "影视剪辑" }, { id: "85", name: "小剧场" }, { id: "184", name: "预告·资讯" }] },
    { id: "177", name: "纪录片" },
    { id: "23", name: "电影" },
    { id: "11", name: "电视剧" },
  ];

  const DYNAMIC_TYPE_FILTERS = [
    {
      key: "type",
      label: "类型",
      options: [
        { id: "all", name: "全部投稿" },
        { id: "video", name: "视频" },
        { id: "pgc", name: "番剧影视" },
      ],
    },
  ];

  const PARTITION_SORT_OPTIONS = [
    { id: "hot", name: "热门" },
    { id: "new", name: "最新" },
    { id: "view", name: "最多播放" },
    { id: "danmaku", name: "最多弹幕" },
  ];

  const BANGUMI_COND_CACHE = Object.create(null);

  async function fetchBangumiFilterGroups(seasonType) {
    if (BANGUMI_COND_CACHE[seasonType]) return BANGUMI_COND_CACHE[seasonType];
    try {
      const js = await apiGet("https://api.bilibili.com/pgc/season/index/condition", {
        season_type: String(seasonType),
        type: "1",
      });
      const data = js.data || {};
      const groups = [];
      if (Array.isArray(data.order) && data.order.length > 0) {
        groups.push({
          key: "order",
          label: "排序",
          options: data.order.map(function (o) {
            return { id: String(o.field), name: cleanText(o.name || "") };
          }),
        });
      }
      const filters = Array.isArray(data.filter) ? data.filter : [];
      for (let i = 0; i < filters.length; i++) {
        const f = filters[i];
        if (!f || !f.field || !Array.isArray(f.values) || f.values.length === 0) continue;
        groups.push({
          key: String(f.field),
          label: cleanText(f.name || f.field),
          options: f.values.map(function (v) {
            return { id: String(v.keyword), name: cleanText(v.name || "全部") };
          }),
        });
      }
      BANGUMI_COND_CACHE[seasonType] = groups;
      return groups;
    } catch (_) {
      return [];
    }
  }

  function cleanText(raw) {
    return String(raw || "")
      .replace(/<em[^>]*>/gi, "")
      .replace(/<\/em>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/\s+/g, " ")
      .trim();
  }

  function absHttps(u) {
    const s = String(u || "").trim();
    if (!s) return null;
    // Bilibili returns a bright light-gray TV icon image for deleted/invalid videos.
    if (s.indexOf("be27fd62c99036dce67efface486fb0a88ffed06") >= 0) return null;
    if (s.startsWith("//")) return "https:" + s;
    return s.replace(/^http:\/\//i, "https://");
  }

  function resizeHdslb(u, spec) {
    const url = absHttps(u);
    if (!url) return null;
    if (!/^https:\/\/[^/]*hdslb\.com\//i.test(url)) return url;
    if (url.indexOf("@") >= 0 || url.indexOf("?") >= 0) return url;
    if (!/\.(jpe?g|png|webp)$/i.test(url)) return url;
    return url + "@" + spec + ".webp";
  }
  function coverUrl(u) { return resizeHdslb(u, "480w_270h_1c"); }
  function posterUrl(u) { return resizeHdslb(u, "360w_480h_1c"); }
  function avatarUrl(u) { return resizeHdslb(u, "96w_96h_1c"); }

  function fmtDur(dur) {
    if (dur === null || dur === undefined || dur === "") return "";
    let sec = 0;
    if (typeof dur === "number") {
      sec = Math.floor(dur);
    } else {
      const s = String(dur).trim();
      if (s.indexOf(":") >= 0) {
        const arr = s.split(":");
        if (arr.length === 2) sec = (parseInt(arr[0], 10) || 0) * 60 + (parseInt(arr[1], 10) || 0);
        else if (arr.length === 3) {
          sec = (parseInt(arr[0], 10) || 0) * 3600 + (parseInt(arr[1], 10) || 0) * 60 + (parseInt(arr[2], 10) || 0);
        }
      } else {
        sec = parseInt(s, 10) || 0;
      }
    }
    if (sec <= 0) return "";
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const ss = sec % 60;
    const pad = function (n) { return n < 10 ? "0" + n : String(n); };
    return h > 0 ? h + ":" + pad(m) + ":" + pad(ss) : m + ":" + pad(ss);
  }

  function fmtCount(n) {
    const v = Number(n || 0);
    if (!isFinite(v) || v <= 0) return "";
    if (v >= 100000000) return (v / 100000000).toFixed(1).replace(/\.0$/, "") + "亿";
    if (v >= 10000) return (v / 10000).toFixed(1).replace(/\.0$/, "") + "万";
    return String(Math.floor(v));
  }

  function fmtTime(ts) {
    let n = 0;
    if (typeof ts === "string") {
      const s = ts.trim();
      if (!s) return "";
      if (/^\d{4}-\d{1,2}-\d{1,2}/.test(s)) {
        const parsed = Date.parse(s.replace(" ", "T"));
        n = isFinite(parsed) ? Math.floor(parsed / 1000) : 0;
      } else {
        n = parseInt(s, 10) || 0;
      }
    } else {
      n = parseInt(ts || 0, 10) || 0;
    }
    if (!n || n <= 0) return "";
    const diff = Math.floor(Date.now() / 1000) - n;
    if (diff < 60) return "刚刚";
    if (diff < 3600) return Math.floor(diff / 60) + "分钟前";
    if (diff < 86400) return Math.floor(diff / 3600) + "小时前";
    if (diff < 86400 * 30) return Math.floor(diff / 86400) + "天前";
    const d = new Date(n * 1000);
    const y = d.getFullYear();
    const nowY = new Date().getFullYear();
    const m = d.getMonth() + 1;
    const day = d.getDate();
    return y === nowY ? m + "-" + day : y + "-" + m + "-" + day;
  }

  function parseCookieMap(cookieHeader) {
    const out = Object.create(null);
    const parts = String(cookieHeader || "").split(";");
    for (let i = 0; i < parts.length; i++) {
      const seg = parts[i].trim();
      if (!seg) continue;
      const eq = seg.indexOf("=");
      if (eq > 0) {
        out[seg.slice(0, eq).trim()] = seg.slice(eq + 1).trim();
      }
    }
    return out;
  }

  function getSharedCookieRaw() {
    try {
      const c = Host.session.getCookieHeader(SHARED_SLOT);
      return c ? String(c).trim() : "";
    } catch (_) {
      return "";
    }
  }

  async function ensureCookie() {
    const raw = getSharedCookieRaw();
    const jar = parseCookieMap(raw);
    const needB3 = !jar.buvid3;
    const needB4 = !jar.buvid4;
    const needBNut = !jar.b_nut;
    if (!needB3 && !needB4 && !needBNut) return raw;
    let fp = Host.cache.get(BUVID_CACHE_KEY);
    if (typeof fp === "string") {
      fp = { b3: fp, b4: "", bNut: "" };
    }
    if ((!fp || (!fp.b3 && needB3) || (!fp.b4 && needB4))) {
      try {
        const resp = await Host.http.get("https://api.bilibili.com/x/frontend/finger/spi", {
          headers: { "User-Agent": UA, Referer: REFERER },
          timeout: 10,
        });
        if (resp && resp.ok) {
          const js = resp.json() || {};
          const d = js.data || {};
          const b3 = d.b_3 ? String(d.b_3) : ((fp && fp.b3) || "");
          const b4 = d.b_4 ? String(d.b_4) : ((fp && fp.b4) || "");
          const bNut = (fp && fp.bNut) || String(Math.floor(Date.now() / 1000));
          if (b3 || b4) {
            fp = { b3: b3, b4: b4, bNut: bNut };
            Host.cache.set(BUVID_CACHE_KEY, fp, BUVID_CACHE_TTL_SEC);
          }
        }
      } catch (_) {}
    }
    const extras = [];
    if (needB3 && fp && fp.b3) extras.push("buvid3=" + fp.b3);
    if (needB4 && fp && fp.b4) extras.push("buvid4=" + fp.b4);
    if (needBNut && fp && fp.bNut) extras.push("b_nut=" + fp.bNut);
    if (extras.length === 0) return raw;
    return raw ? raw + "; " + extras.join("; ") : extras.join("; ");
  }

  function getAuthMeta() {
    const raw = getSharedCookieRaw();
    const jar = parseCookieMap(raw);
    return {
      loggedIn: Boolean(jar.SESSDATA),
      csrf: jar.bili_jct || "",
      uid: jar.DedeUserID || "",
      cookie: raw,
    };
  }

  async function apiGet(url, params, extraHeaders) {
    const cookie = await ensureCookie();
    const headers = Object.assign(
      {
        "User-Agent": UA,
        Referer: REFERER,
        Origin: ORIGIN,
        Accept: "application/json, text/plain, */*",
      },
      extraHeaders || {}
    );
    if (cookie) headers.Cookie = cookie;
    const resp = await Host.http.get(url, {
      params: params || undefined,
      headers: headers,
      timeout: 12,
    });
    if (!resp || !resp.ok) return { code: -1, message: "HTTP " + ((resp && resp.status) || 0) };
    const js = resp.json();
    return js && typeof js === "object" ? js : { code: -1 };
  }

  async function apiPostForm(url, form, queryParams) {
    const cookie = await ensureCookie();
    const headers = {
      "User-Agent": UA,
      Referer: REFERER,
      Origin: ORIGIN,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json, text/plain, */*",
    };
    if (cookie) headers.Cookie = cookie;
    const body = Object.keys(form)
      .map(function (k) {
        return encodeURIComponent(k) + "=" + encodeURIComponent(String(form[k]));
      })
      .join("&");
    const resp = await Host.http.post(url, body, {
      params: queryParams || undefined,
      headers: headers,
      timeout: 12,
    });
    if (!resp || !resp.ok) return { code: -1, message: "HTTP " + ((resp && resp.status) || 0) };
    return resp.json() || { code: -1 };
  }

  function postActionResult(js) {
    if (!js || typeof js !== "object") return { ok: false, message: "响应解析失败" };
    if (js.code === -101 || js.code === -111) {
      return {
        ok: false,
        needLogin: true,
        message: js.message || "登录态已失效，请重新登录",
      };
    }
    return { ok: js.code === 0, message: js.message || "" };
  }

  function extractWbiKeyFromUrl(u) {
    const s = String(u || "");
    const slash = s.lastIndexOf("/");
    const file = slash >= 0 ? s.slice(slash + 1) : s;
    const dot = file.indexOf(".");
    return dot >= 0 ? file.slice(0, dot) : file;
  }

  function getMixinKey(orig) {
    let out = "";
    for (let i = 0; i < 32; i++) {
      out += orig.charAt(MIXIN_KEY_ENC_TAB[i]);
    }
    return out;
  }

  async function getWbiKeys() {
    const cached = Host.cache.get(WBI_CACHE_KEY);
    if (cached && cached.imgKey && cached.subKey) return cached;
    const nav = await apiGet("https://api.bilibili.com/x/web-interface/nav");
    const wbi = (nav.data && nav.data.wbi_img) || {};
    const imgKey = extractWbiKeyFromUrl(wbi.img_url);
    const subKey = extractWbiKeyFromUrl(wbi.sub_url);
    if (imgKey && subKey) {
      const keys = { imgKey: imgKey, subKey: subKey };
      Host.cache.set(WBI_CACHE_KEY, keys, WBI_CACHE_TTL_SEC);
      return keys;
    }
    return null;
  }

  async function wbiSign(params) {
    const keys = await getWbiKeys();
    const out = Object.assign({}, params || {});
    if (!keys) return out;
    const mixin = getMixinKey(keys.imgKey + keys.subKey);
    out.wts = String(Math.floor(Date.now() / 1000));
    const filtered = Object.keys(out)
      .sort()
      .map(function (k) {
        const v = String(out[k] === undefined || out[k] === null ? "" : out[k]).replace(/[!'()*]/g, "");
        return encodeURIComponent(k) + "=" + encodeURIComponent(v);
      })
      .join("&");
    out.w_rid = Host.crypto.md5(filtered + mixin);
    return out;
  }

  async function wbiGet(url, params, extraHeaders) {
    const signed = await wbiSign(params);
    const js = await apiGet(url, signed, extraHeaders);
    if (js && js.code === -352) {
      Host.cache.del(WBI_CACHE_KEY);
      const resigned = await wbiSign(params);
      return apiGet(url, resigned, extraHeaders);
    }
    return js;
  }

  function fmtYmd(d) {
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const day = d.getDate();
    return String(y) + (m < 10 ? "0" + m : String(m)) + (day < 10 ? "0" + day : String(day));
  }

  function mapReplyItem(r, aid, forcePinned) {
    const m = r.member || {};
    const c = r.content || {};
    const pics = Array.isArray(c.pictures)
      ? c.pictures.map(function (pic) { return absHttps(pic.img_src || ""); }).filter(Boolean)
      : [];
    return {
      id: String(r.rpid_str || r.rpid || ""),
      rpid: String(r.rpid_str || r.rpid || ""),
      oid: aid,
      authorId: String(m.mid || ""),
      authorName: cleanText(m.uname || ""),
      authorAvatar: absHttps(m.avatar || ""),
      text: String(c.message || "").replace(/<br\s*\/?>/gi, "\n").trim(),
      likeText: fmtCount(r.like || 0),
      liked: Boolean(r.action === 1),
      upLiked: Boolean(r.up_action && r.up_action.like),
      pinned: Boolean(forcePinned || r.is_top),
      timeText: fmtTime(r.ctime || 0),
      replyCount: parseInt(r.rcount || 0, 10) || 0,
      pictures: pics,
      previewReplies: Array.isArray(r.replies)
        ? r.replies.slice(0, 2).map(function (sub) {
            return {
              id: String(sub.rpid_str || sub.rpid || ""),
              rpid: String(sub.rpid_str || sub.rpid || ""),
              oid: aid,
              authorId: String((sub.member && sub.member.mid) || ""),
              authorName: cleanText((sub.member && sub.member.uname) || ""),
              authorAvatar: absHttps((sub.member && sub.member.avatar) || ""),
              text: String((sub.content && sub.content.message) || "").trim(),
              likeText: fmtCount(sub.like || 0),
              liked: Boolean(sub.action === 1),
              timeText: fmtTime(sub.ctime || 0),
              replyCount: 0,
              pictures: [],
            };
          })
        : [],
    };
  }

  function mapVideoCard(it, opts) {
    if (!it || typeof it !== "object") return null;
    const bvid = String(
      it.bvid || (it.history && it.history.bvid) || (it.param && String(it.param).startsWith("BV") ? it.param : "") || ""
    ).trim();
    const aid = String((opts && opts.aid) || it.aid || it.id || (it.history && it.history.oid) || "").trim();
    const cid = String(
      (opts && opts.cid) || it.cid || (it.history && it.history.cid) || (it.pages && it.pages[0] && it.pages[0].cid) || ""
    ).trim();
    const id = bvid || (aid ? "av" + aid : "");
    if (!id) return null;
    const title = cleanText(it.title || "");
    if (!title) return null;
    const owner = it.owner || it.upper || {};
    const stat = it.stat || it.cnt_info || {};
    const dur = it.duration || it.length || 0;
    const durText = fmtDur(dur);
    const reasonRaw = (opts && opts.badge) || (it.rcmd_reason && it.rcmd_reason.content) || "";
    const reasonClean = cleanText(reasonRaw);
    let badgeText = reasonClean && reasonClean.length <= 8 ? reasonClean : "";
    if (!badgeText && (Number(it.attr || 0) === 9 || title === "已失效视频")) {
      badgeText = "已失效";
    }
    const card = {
      id: id,
      kind: "video",
      aid: /^\d+$/.test(aid) ? aid : "",
      title: title,
      cover: coverUrl(it.pic || it.cover || ""),
      durationText: durText,
      durationSec: typeof dur === "number" ? Math.floor(dur) : 0,
      authorId: String(owner.mid || it.mid || "").trim(),
      authorName: cleanText(owner.name || it.author || ""),
      authorAvatar: avatarUrl(owner.face || ""),
      viewText: fmtCount(stat.view || stat.play || it.play || 0),
      danmakuText: fmtCount(stat.danmaku || it.danmaku || it.video_review || 0),
      timeText: fmtTime(it.pubdate || it.created || it.view_at || it.fav_time || 0),
      badge: badgeText,
    };
    if (/^\d+$/.test(cid)) {
      card.cid = cid;
    }
    if (opts && opts.favId) {
      card.favId = String(opts.favId);
    }
    if (opts && opts.removable !== undefined) {
      card.removable = Boolean(opts.removable);
    }
    if (opts && opts.historyKey) {
      card.historyKey = String(opts.historyKey);
    }
    if (opts && opts.resumePositionSec > 0) {
      card.resumePositionSec = Math.floor(opts.resumePositionSec);
    }
    if (opts && opts.resumeEpisodeId) {
      card.resumeEpisodeId = String(opts.resumeEpisodeId);
    }
    if (opts && opts.resumeEpisodeLabel) {
      card.resumeEpisodeLabel = String(opts.resumeEpisodeLabel);
    }
    if (opts && opts.progressText) {
      card.progressText = String(opts.progressText);
    }
    return card;
  }

  function mapBangumiCard(it) {
    if (!it || typeof it !== "object") return null;
    const ssId = String(it.season_id || "").trim();
    if (!ssId) return null;
    const title = cleanText(it.title || it.season_title || "");
    if (!title) return null;
    const score = it.score || (it.rating && it.rating.score) || "";
    return {
      id: "pgc:ss" + ssId,
      kind: "bangumi",
      title: title,
      cover: posterUrl(it.cover || it.square_cover || ""),
      badge: score ? String(score) + "分" : (it.badge || ""),
      progressText: cleanText(it.index_show || (it.new_ep && it.new_ep.index_show) || it.order || ""),
      viewText: cleanText(it.order || ""),
    };
  }

  function secToVttTime(sec) {
    const ms = Math.max(0, Math.floor(Number(sec || 0) * 1000));
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const rem = ms % 1000;
    const pad2 = function (n) { return n < 10 ? "0" + n : String(n); };
    const pad3 = function (n) { return n < 10 ? "00" + n : n < 100 ? "0" + n : String(n); };
    return pad2(h) + ":" + pad2(m) + ":" + pad2(s) + "." + pad3(rem);
  }

  function biliJsonSubToVtt(subJson) {
    const body = (subJson && Array.isArray(subJson.body)) ? subJson.body : [];
    if (body.length === 0) return "";
    const lines = ["WEBVTT", ""];
    for (let i = 0; i < body.length; i++) {
      const it = body[i];
      if (!it || !it.content) continue;
      lines.push(secToVttTime(it.from) + " --> " + secToVttTime(it.to));
      lines.push(String(it.content));
      lines.push("");
    }
    return lines.join("\n");
  }

  function isSlowBiliCdn(u) {
    const s = String(u || "").trim();
    if (!s) return false;
    if (/(\.mcdn\.bilivideo\.cn|\.szbdyd\.com|\.pcdn\.|mirrorakam)/i.test(s)) return true;
    const pm = /^https?:\/\/(?:\[[^\]]+\]|[^/?#:]+):(\d+)(?:[/?#]|$)/i.exec(s);
    if (pm && pm[1] !== "80" && pm[1] !== "443") return true;
    return false;
  }

  function pickDashUrls(node) {
    const raw = [];
    const base = String((node && (node.baseUrl || node.base_url)) || "").trim();
    if (base) raw.push(base);
    const rawBackups = (node && (node.backupUrl || node.backup_url)) || [];
    if (Array.isArray(rawBackups)) {
      for (let i = 0; i < rawBackups.length; i++) {
        const u = String(rawBackups[i] || "").trim();
        if (u && raw.indexOf(u) < 0) raw.push(u);
      }
    }
    const fast = [];
    const slow = [];
    for (let i = 0; i < raw.length; i++) {
      if (isSlowBiliCdn(raw[i])) slow.push(raw[i]);
      else fast.push(raw[i]);
    }
    const ordered = fast.concat(slow);
    return { primary: ordered[0] || "", backups: ordered.slice(1) };
  }

  function extractDashSegmentBase(node) {
    const sb = (node && (node.SegmentBase || node.segment_base)) || null;
    const rawInit = String((sb && (sb.Initialization || sb.initialization)) || "").trim();
    const rawIndex = String((sb && (sb.indexRange || sb.index_range)) || "").trim();
    return {
      initRange: /^\d+-\d+$/.test(rawInit) ? rawInit : "",
      indexRange: /^\d+-\d+$/.test(rawIndex) ? rawIndex : "",
    };
  }

  async function resolveShortUrl(shortUrl) {
    try {
      const resp = await Host.http.get(shortUrl, {
        headers: { "User-Agent": UA },
        followRedirects: true,
        timeout: 8,
      });
      return String((resp && (resp.finalUrl || resp.url)) || "");
    } catch (_) {
      return "";
    }
  }

  async function parseDirectTarget(raw) {
    let s = String(raw || "").trim();
    if (!s) return null;
    if (/b23\.tv\//i.test(s)) {
      const urlMatch = s.match(/https?:\/\/b23\.tv\/[A-Za-z0-9_-]+/i);
      if (urlMatch) {
        const resolved = await resolveShortUrl(urlMatch[0]);
        if (resolved) s = resolved;
      }
    }
    const cleaned = s.replace(/[?#].*$/, "");
    const bv = s.match(/\b(BV[0-9A-Za-z]{10})\b/);
    if (bv) return { kind: "video", id: bv[1] };
    const av =
      cleaned.match(/^(?:av|AV)(\d+)$/) ||
      cleaned.match(/bilibili\.com\/video\/av(\d+)/i) ||
      s.match(/[?&](?:aid|av)=(\d+)/i);
    if (av) return { kind: "video", id: "av" + av[1] };
    const ss = cleaned.match(/^(?:ss|SS)(\d+)$/) || cleaned.match(/bangumi\/play\/ss(\d+)/i);
    if (ss) return { kind: "video", id: "pgc:ss" + ss[1] };
    const ep = cleaned.match(/^(?:ep|EP)(\d+)$/) || cleaned.match(/bangumi\/play\/ep(\d+)/i);
    if (ep) return { kind: "video", id: "pgc:ep" + ep[1] };
    const uid = cleaned.match(/^(?:uid|UID)[:：\s]*(\d+)$/) || cleaned.match(/space\.bilibili\.com\/(\d+)/i);
    if (uid) return { kind: "author", id: uid[1] };
    return null;
  }

  function buildDanmakuTracks(cid, durationSec) {
    const numCid = String(cid || "").trim();
    if (!/^\d+$/.test(numCid)) return [];
    const segCount = Math.min(20, Math.max(1, Math.ceil((Number(durationSec || 360) || 360) / 360)));
    const segUrls = [];
    for (let i = 1; i <= segCount; i++) {
      segUrls.push(
        "https://api.bilibili.com/x/v2/dm/web/seg.so?type=1&oid=" + numCid + "&segment_index=" + i
      );
    }
    return [
      {
        label: "哔哩哔哩 (Protobuf)",
        format: "bilibili_dm_pb",
        segmentUrls: segUrls,
        headers: { Referer: REFERER, "User-Agent": UA },
      },
      {
        label: "哔哩哔哩 (XML)",
        format: "bilibili_xml",
        url: "https://comment.bilibili.com/" + numCid + ".xml",
        headers: { Referer: REFERER, "User-Agent": UA },
      },
    ];
  }

  async function fetchCurrentUser(force) {
    const auth = getAuthMeta();
    if (!auth.loggedIn) {
      Host.cache.del(NAV_CACHE_KEY);
      return { loggedIn: false };
    }
    if (!force) {
      const cached = Host.cache.get(NAV_CACHE_KEY);
      if (
        cached &&
        cached.loggedIn &&
        (!auth.uid || String(cached.uid || "") === String(auth.uid))
      ) {
        return cached;
      }
    }
    try {
      const nav = await apiGet("https://api.bilibili.com/x/web-interface/nav");
      const d = nav.data || {};
      if (d.isLogin) {
        const user = {
          loggedIn: true,
          uid: String(d.mid || auth.uid || ""),
          name: cleanText(d.uname || ""),
          avatar: avatarUrl(d.face || ""),
          vipLabel: (d.vipLabel && d.vipLabel.text) || (d.vipStatus === 1 ? "大会员" : ""),
        };
        if (d.wbi_img && d.wbi_img.img_url && d.wbi_img.sub_url) {
          Host.cache.set(
            WBI_CACHE_KEY,
            {
              imgKey: extractWbiKeyFromUrl(d.wbi_img.img_url),
              subKey: extractWbiKeyFromUrl(d.wbi_img.sub_url),
            },
            WBI_CACHE_TTL_SEC
          );
        }
        Host.cache.set(NAV_CACHE_KEY, user, 300);
        return user;
      }
    } catch (_) {}
    return { loggedIn: true, uid: auth.uid, name: "B站用户" };
  }

  globalThis.MioVidCommunity = {
    async channels() {
      const user = await fetchCurrentUser(false);
      return {
        user: user,
        channels: [
          { id: "recommend", name: "推荐", group: "discover", refreshable: true, layout: "grid16x9" },
          { id: "popular", name: "热门", group: "discover", layout: "grid16x9", subTabs: POPULAR_SUB_TABS },
          { id: "dynamic", name: "动态", group: "discover", requiresAuth: true, supportsAuthorFilter: true, layout: "grid16x9", filterGroups: DYNAMIC_TYPE_FILTERS },
          { id: "bangumi", name: "番剧", group: "discover", layout: "poster2x3", subTabs: BANGUMI_SUB_TABS },
          {
            id: "partition",
            name: "分区",
            group: "discover",
            layout: "grid16x9",
            subTabs: PARTITION_SUB_TABS.map(function (p) { return { id: p.id, name: p.name }; }),
          },
          { id: "following_authors", name: "我的关注", group: "discover", kind: "authors", requiresAuth: true, layout: "grid16x9" },
          { id: "history", name: "历史", group: "library", requiresAuth: true, layout: "grid16x9" },
          { id: "favorites", name: "收藏", group: "library", requiresAuth: true, layout: "grid16x9" },
          { id: "watchlater", name: "稍后再看", group: "library", requiresAuth: true, layout: "grid16x9" },
          { id: "bangumi_follow", name: "追番追剧", group: "library", requiresAuth: true, layout: "poster2x3" },
        ],
      };
    },

    async feed(payload) {
      const p = payload || {};
      const ch = String(p.channelId || "recommend");
      const subTab = String(p.subTabId || "").trim();
      const page = Math.max(1, parseInt(p.page || 1, 10) || 1);
      const cursor = String(p.cursor || "").trim();
      const auth = getAuthMeta();

      if (ch === "recommend") {
        const js = await wbiGet("https://api.bilibili.com/x/web-interface/wbi/index/top/feed/rcmd", {
          ps: "20",
          fresh_type: "4",
          fresh_idx: String(page),
          fresh_idx_1h: String(page),
        });
        let raw = (js.data && js.data.item) || [];
        if (!Array.isArray(raw) || raw.length === 0) {
          const pop = await apiGet("https://api.bilibili.com/x/web-interface/popular", { ps: "20", pn: String(page) });
          raw = (pop.data && pop.data.list) || [];
        }
        const items = raw.map(function (it) { return mapVideoCard(it); }).filter(Boolean);
        return { items: items, hasMore: items.length > 0, nextCursor: String(page + 1) };
      }

      if (ch === "popular") {
        const tab = subTab || "hot";
        if (tab === "hot") {
          const js = await apiGet("https://api.bilibili.com/x/web-interface/popular", { ps: "20", pn: String(page) });
          const raw = (js.data && js.data.list) || [];
          const items = raw.map(function (it) { return mapVideoCard(it); }).filter(Boolean);
          return { items: items, hasMore: Boolean(js.data && !js.data.no_more && items.length > 0), nextCursor: String(page + 1) };
        }
        if (tab === "weekly") {
          const listJs = await apiGet("https://api.bilibili.com/x/web-interface/popular/series/list");
          const issues = (listJs.data && listJs.data.list) || [];
          const latest = issues.length > 0 ? issues[0].number : 0;
          if (!latest) return { items: [], hasMore: false };
          const one = await apiGet("https://api.bilibili.com/x/web-interface/popular/series/one", { number: String(latest) });
          const raw = (one.data && one.data.list) || [];
          const items = raw.map(function (it) { return mapVideoCard(it, { badge: "第" + latest + "期" }); }).filter(Boolean);
          return { items: items, hasMore: false };
        }
        if (tab === "precious") {
          const js = await apiGet("https://api.bilibili.com/x/web-interface/popular/precious", { page_size: "100", page: "1" });
          const raw = (js.data && js.data.list) || [];
          const items = raw.map(function (it) { return mapVideoCard(it, { badge: "必刷" }); }).filter(Boolean);
          return { items: items, hasMore: false };
        }
        const rid = tab.startsWith("rank:") ? tab.slice(5) : "0";
        const js = await apiGet("https://api.bilibili.com/x/web-interface/ranking/v2", { rid: rid, type: "all" });
        const raw = (js.data && js.data.list) || [];
        const items = raw.map(function (it, idx) { return mapVideoCard(it, { badge: "TOP " + (idx + 1) }); }).filter(Boolean);
        return { items: items, hasMore: false };
      }

      if (ch === "dynamic") {
        if (!auth.loggedIn) return { items: [], hasMore: false, needLogin: true };
        const filters = p.filters || {};
        const dynType = String(filters.type || "video");
        const authorFilterId = String(p.authorId || "").trim();
        const params = { type: dynType === "all" ? "all" : dynType === "pgc" ? "pgc" : "video" };
        if (authorFilterId) params.host_mid = authorFilterId;
        if (cursor && page > 1) params.offset = cursor;

        let authorFilters = undefined;
        if (page === 1) {
          try {
            const pJs = await apiGet("https://api.bilibili.com/x/polymer/web-dynamic/v1/portal");
            const upList = (pJs.data && pJs.data.up_list) || [];
            authorFilters = upList.slice(0, 30).map(function (u) {
              return {
                id: String(u.mid || ""),
                name: cleanText(u.uname || ""),
                avatar: avatarUrl(u.face || ""),
                hasUpdate: Boolean(u.has_update),
              };
            });
          } catch (_) {}
        }

        const js = await apiGet("https://api.bilibili.com/x/polymer/web-dynamic/v1/feed/all", params);
        const list = (js.data && js.data.items) || [];
        const items = [];
        for (let i = 0; i < list.length; i++) {
          const entry = list[i];
          const modAuth = (entry.modules && entry.modules.module_author) || {};
          const modDyn = (entry.modules && entry.modules.module_dynamic) || {};
          const orig = entry.orig || {};
          const origAuth = (orig.modules && orig.modules.module_author) || {};
          const origDyn = (orig.modules && orig.modules.module_dynamic) || {};
          const arc = (modDyn.major && modDyn.major.archive) || (origDyn.major && origDyn.major.archive);
          const pgc = (modDyn.major && modDyn.major.pgc) || (origDyn.major && origDyn.major.pgc);
          const isOrig = !(modDyn.major && (modDyn.major.archive || modDyn.major.pgc));
          const cardAuth = isOrig && origAuth.name ? origAuth : modAuth;
          if (arc && arc.bvid) {
            items.push({
              id: String(arc.bvid),
              kind: "video",
              aid: arc.aid ? String(arc.aid) : "",
              title: cleanText(arc.title || ""),
              cover: coverUrl(arc.cover || ""),
              durationText: String(arc.duration_text || ""),
              authorId: String(cardAuth.mid || ""),
              authorName: cleanText(cardAuth.name || ""),
              authorAvatar: avatarUrl(cardAuth.face || ""),
              viewText: (arc.stat && arc.stat.play) || "",
              danmakuText: (arc.stat && arc.stat.danmaku) || "",
              timeText: cleanText(modAuth.pub_time || cardAuth.pub_time || ""),
            });
          } else if (pgc && pgc.epid) {
            items.push({
              id: "pgc:ep" + pgc.epid,
              kind: "bangumi",
              title: cleanText(pgc.title || ""),
              cover: posterUrl(pgc.cover || ""),
              badge: cleanText((pgc.badge && pgc.badge.text) || "番剧"),
              authorName: cleanText(cardAuth.name || ""),
              timeText: cleanText(modAuth.pub_time || cardAuth.pub_time || ""),
            });
          }
        }
        return {
          items: items,
          hasMore: Boolean(js.data && js.data.has_more),
          nextCursor: (js.data && js.data.offset) || "",
          authorFilters: authorFilters,
        };
      }

      if (ch === "bangumi") {
        const tab = subTab || "1";
        if (tab === "timeline") {
          const js = await apiGet("https://api.bilibili.com/pgc/web/timeline", { types: "1", before: "2", after: "4" });
          const days = Array.isArray(js.result) ? js.result : [];
          const items = [];
          for (let d = 0; d < days.length; d++) {
            const eps = days[d].episodes || [];
            for (let j = 0; j < eps.length; j++) {
              const e = eps[j];
              if (!e.season_id) continue;
              items.push({
                id: "pgc:ss" + e.season_id,
                kind: "bangumi",
                title: cleanText(e.title || ""),
                cover: posterUrl(e.cover || e.square_cover || ""),
                badge: days[d].is_today ? "今日" : String(days[d].date || ""),
                progressText: cleanText((e.pub_time || "") + " " + (e.pub_index || "")),
              });
            }
          }
          return { items: items, hasMore: false, filterGroups: [] };
        }
        const filters = p.filters || {};
        const filterGroups = page === 1 ? await fetchBangumiFilterGroups(tab) : undefined;
        const params = {
          order: String(filters.order || "2"),
          sort: "0",
          page: String(page),
          pagesize: "20",
          type: "1",
          season_type: tab,
        };
        const filterKeys = Object.keys(filters);
        for (let i = 0; i < filterKeys.length; i++) {
          const k = filterKeys[i];
          if (k === "order" || k === "config") continue;
          const val = String(filters[k] || "").trim();
          if (val && val !== "-1") params[k] = val;
        }
        const js = await apiGet("https://api.bilibili.com/pgc/season/index/result", params);
        const list = (js.data && js.data.list) || [];
        const items = list.map(mapBangumiCard).filter(Boolean);
        return {
          items: items,
          hasMore: Boolean(js.data && js.data.has_next),
          nextCursor: String(page + 1),
          filterGroups: filterGroups,
        };
      }

      if (ch === "partition") {
        const parentRid = subTab || "1";
        const filters = p.filters || {};
        const sort = String(filters.sort || "hot");
        const childRid = String(filters.subRid || parentRid);
        const pDef = PARTITION_SUB_TABS.find(function (x) { return x.id === parentRid; });
        const filterGroups = [
          { key: "sort", label: "排序", options: PARTITION_SORT_OPTIONS },
        ];
        if (pDef && Array.isArray(pDef.children) && pDef.children.length > 0) {
          filterGroups.push({
            key: "subRid",
            label: "子分区",
            options: pDef.children,
          });
        }
        let items = [];
        let hasMore = false;
        if (childRid !== parentRid) {
          const now = new Date();
          const fromDate = new Date(now.getTime() - 7 * 86400000);
          const js = await apiGet("https://s.search.bilibili.com/cate/search", {
            main_ver: "v3",
            search_type: "video",
            view_type: "hot_rank",
            copy_right: "-1",
            cate_id: childRid,
            page: String(page),
            pagesize: "20",
            order: sort === "new" ? "pubdate" : sort === "danmaku" ? "dm" : "click",
            time_from: fmtYmd(fromDate),
            time_to: fmtYmd(now),
          });
          const resList = Array.isArray(js.result) ? js.result : [];
          items = resList.map(function (it) { return mapVideoCard(it); }).filter(Boolean);
          hasMore = items.length >= 16;
          if (items.length === 0 && page === 1) {
            const reg = await apiGet("https://api.bilibili.com/x/web-interface/ranking/region", {
              rid: childRid,
              day: "3",
            });
            const regList = Array.isArray(reg.data) ? reg.data : [];
            items = regList.map(function (it) { return mapVideoCard(it); }).filter(Boolean);
            hasMore = false;
          }
        } else if (sort === "new") {
          const nl = await apiGet("https://api.bilibili.com/x/web-interface/newlist", {
            rid: childRid,
            ps: "20",
            pn: String(page),
          });
          items = ((nl.data && nl.data.archives) || []).map(function (it) { return mapVideoCard(it); }).filter(Boolean);
          hasMore = items.length >= 16;
        } else {
          const js = await apiGet("https://api.bilibili.com/x/web-interface/ranking/v2", {
            rid: childRid,
            type: "all",
          });
          const raw = (js.data && js.data.list) || [];
          if (Array.isArray(raw) && raw.length > 0) {
            const sorted = raw.slice();
            if (sort === "view") {
              sorted.sort(function (a, b) { return ((b.stat && b.stat.view) || 0) - ((a.stat && a.stat.view) || 0); });
            } else if (sort === "danmaku") {
              sorted.sort(function (a, b) { return ((b.stat && b.stat.danmaku) || 0) - ((a.stat && a.stat.danmaku) || 0); });
            }
            items = sorted.map(function (it, idx) {
              return mapVideoCard(it, sort === "hot" ? { badge: "TOP " + (idx + 1) } : undefined);
            }).filter(Boolean);
            hasMore = false;
          } else {
            const nl = await apiGet("https://api.bilibili.com/x/web-interface/newlist", {
              rid: childRid,
              ps: "20",
              pn: String(page),
            });
            const archives = ((nl.data && nl.data.archives) || []).slice();
            if (sort === "view") {
              archives.sort(function (a, b) { return ((b.stat && b.stat.view) || 0) - ((a.stat && a.stat.view) || 0); });
            } else if (sort === "danmaku") {
              archives.sort(function (a, b) { return ((b.stat && b.stat.danmaku) || 0) - ((a.stat && a.stat.danmaku) || 0); });
            }
            items = archives.map(function (it) { return mapVideoCard(it); }).filter(Boolean);
            hasMore = archives.length >= 16;
          }
        }
        return { items: items, hasMore: hasMore, nextCursor: String(page + 1), filterGroups: filterGroups };
      }

      if (ch === "following_authors") {
        if (!auth.loggedIn) return { items: [], authors: [], hasMore: false, needLogin: true };
        const user = await fetchCurrentUser(false);
        const uid = user.uid || auth.uid;
        if (!uid) return { items: [], authors: [], hasMore: false, needLogin: true };
        let subTabs = undefined;
        if (page === 1) {
          try {
            const tJs = await apiGet("https://api.bilibili.com/x/relation/tags");
            const tags = Array.isArray(tJs.data) ? tJs.data : [];
            subTabs = [{ id: "all", name: "全部关注" }].concat(
              tags.map(function (tg) {
                return { id: String(tg.tagid), name: cleanText(tg.name || "") + " (" + (tg.count || 0) + ")" };
              })
            );
          } catch (_) {}
        }
        const kw = String(p.keyword || "").trim();
        let js;
        if (kw) {
          js = await apiGet("https://api.bilibili.com/x/relation/followings/search", {
            vmid: uid,
            pn: String(page),
            ps: "30",
            name: kw,
          });
        } else if (subTab && subTab !== "all") {
          js = await apiGet("https://api.bilibili.com/x/relation/tag", {
            mid: uid,
            tagid: subTab,
            pn: String(page),
            ps: "30",
          });
        } else {
          js = await apiGet("https://api.bilibili.com/x/relation/followings", {
            vmid: uid,
            pn: String(page),
            ps: "30",
            order: "desc",
          });
        }
        const list = Array.isArray(js.data) ? js.data : ((js.data && js.data.list) || []);
        const authors = list.map(function (u) {
          return {
            id: String(u.mid || ""),
            name: cleanText(u.uname || ""),
            avatar: avatarUrl(u.face || ""),
            bio: cleanText(u.sign || ""),
            followed: true,
          };
        });
        const total = parseInt((js.data && js.data.total) || 0, 10) || 0;
        return {
          items: [],
          authors: authors,
          subTabs: subTabs,
          hasMore: total > 0 ? page * 30 < total : list.length >= 30,
          nextCursor: String(page + 1),
        };
      }

      if (ch === "history") {
        if (!auth.loggedIn) return { items: [], hasMore: false, needLogin: true };
        const filters = p.filters || {};
        const biz = String(filters.business || "all");
        const kw = String(p.keyword || "").trim();
        let js;
        if (kw) {
          js = await apiGet("https://api.bilibili.com/x/web-interface/history/search", {
            keyword: kw,
            pn: String(page),
            business: biz === "all" ? "all" : biz,
          });
        } else {
          const params = { type: biz === "all" ? "all" : biz, ps: "20" };
          if (cursor && page > 1) {
            const parts = cursor.split(":");
            if (parts.length === 2) {
              params.max = parts[0];
              params.view_at = parts[1];
            }
          }
          js = await apiGet("https://api.bilibili.com/x/web-interface/history/cursor", params);
        }
        const raw = (js.data && js.data.list) || [];
        const items = [];
        for (let i = 0; i < raw.length; i++) {
          const h = raw[i];
          const hist = h.history || {};
          const business = String(hist.business || "archive");
          if (business !== "archive" && business !== "pgc") continue;
          const isPgc = business === "pgc";
          const id = isPgc
            ? (hist.epid ? "pgc:ep" + hist.epid : "")
            : String(hist.bvid || "");
          if (!id) continue;
          const prog = parseInt(h.progress || 0, 10) || 0;
          const dur = parseInt(h.duration || 0, 10) || 0;
          const progLabel = prog < 0 ? "已看完" : prog > 0 ? "看到 " + fmtDur(prog) : "";
          const histKey = isPgc
            ? ("pgc_" + (hist.oid || hist.epid || ""))
            : ("archive_" + (hist.oid || h.kid || ""));
          items.push({
            id: id,
            kind: isPgc ? "bangumi" : "video",
            aid: isPgc ? "" : String(hist.oid || ""),
            title: cleanText(h.title || ""),
            cover: coverUrl(h.cover || (Array.isArray(h.covers) ? h.covers[0] : "") || ""),
            durationText: fmtDur(dur),
            durationSec: dur,
            authorId: String(h.author_mid || ""),
            authorName: cleanText(h.author_name || h.show_title || ""),
            authorAvatar: avatarUrl(h.author_face || ""),
            timeText: fmtTime(h.view_at || 0),
            progressText: progLabel,
            resumePositionSec: prog > 0 ? prog : 0,
            resumeEpisodeId: hist.cid ? String(hist.cid) : (hist.epid ? String(hist.epid) : ""),
            resumeEpisodeLabel: cleanText(hist.part || h.show_title || ""),
            historyKey: histKey,
            removable: Boolean(histKey && histKey.indexOf("_") > 0),
          });
        }
        const c = (js.data && js.data.cursor) || {};
        const hasMore = kw
          ? Boolean(raw.length >= 15)
          : Boolean(c.max && c.view_at && raw.length > 0);
        return {
          items: items,
          hasMore: hasMore,
          nextCursor: kw ? String(page + 1) : (hasMore ? String(c.max) + ":" + String(c.view_at) : ""),
        };
      }

      if (ch === "favorites") {
        if (!auth.loggedIn) return { items: [], hasMore: false, needLogin: true };
        const user = await fetchCurrentUser(false);
        const uid = user.uid || auth.uid;
        if (!uid) return { items: [], hasMore: false, needLogin: true };
        const kw = String(p.keyword || "").trim();
        const filters = p.filters || {};
        const order = String(filters.order || "mtime");
        const favCacheKey = "bili_comm:fav_folders:" + uid;
        let cachedFolders = Host.cache.get(favCacheKey);
        let subTabs;
        let defaultMediaId = "";
        if (cachedFolders && Array.isArray(cachedFolders.subTabs)) {
          subTabs = cachedFolders.subTabs;
          defaultMediaId = String(cachedFolders.defaultMediaId || "");
        } else {
          const cookie = await ensureCookie();
          const batch = await Host.http.batch(
            [
              {
                url: "https://api.bilibili.com/x/v3/fav/folder/created/list-all",
                method: "GET",
                params: { up_mid: uid },
                headers: { "User-Agent": UA, Referer: REFERER, Cookie: cookie },
                timeout: 10,
              },
              {
                url: "https://api.bilibili.com/x/v3/fav/folder/collected/list",
                method: "GET",
                params: { up_mid: uid, pn: "1", ps: "50", platform: "web" },
                headers: { "User-Agent": UA, Referer: REFERER, Cookie: cookie },
                timeout: 10,
              },
            ],
            2
          );
          const created = (((batch[0] && batch[0].ok && batch[0].response && batch[0].response.json()) || {}).data || {}).list || [];
          const collected = (((batch[1] && batch[1].ok && batch[1].response && batch[1].response.json()) || {}).data || {}).list || [];
          subTabs = created
            .map(function (f) {
              return { id: String(f.id), name: cleanText(f.title || "收藏夹") + " (" + (f.media_count || 0) + ")" };
            })
            .concat(
              collected.map(function (f) {
                const prefix = Number(f.attr || 0) === 119 || String(f.type || "") === "21" ? "season:" : "col:";
                return { id: prefix + String(f.id), name: "[订阅] " + cleanText(f.title || "合集") + " (" + (f.media_count || 0) + ")" };
              })
            );
          defaultMediaId = created.length > 0 ? String(created[0].id) : (subTabs.length > 0 ? subTabs[0].id : "");
          try {
            Host.cache.set(favCacheKey, { subTabs: subTabs, defaultMediaId: defaultMediaId }, FAV_FOLDERS_TTL_SEC);
          } catch (_) {}
        }
        const mediaToken = subTab || defaultMediaId;
        if (!mediaToken) return { items: [], hasMore: false, subTabs: subTabs };

        let medias = [];
        let hasMore = false;
        if (mediaToken.startsWith("season:")) {
          const sid = mediaToken.slice(7);
          const res = await apiGet("https://api.bilibili.com/x/space/fav/season/list", {
            season_id: sid,
            pn: String(page),
            ps: "20",
          });
          medias = (res.data && res.data.medias) || [];
          hasMore = Boolean(res.data && res.data.has_more);
        } else {
          const mediaId = mediaToken.startsWith("col:") ? mediaToken.slice(4) : mediaToken;
          const isOwned = !mediaToken.startsWith("col:");
          const q = {
            media_id: mediaId,
            ps: "20",
            pn: String(page),
            platform: "web",
            order: order,
          };
          if (kw) q.keyword = kw;
          const res = await apiGet("https://api.bilibili.com/x/v3/fav/resource/list", q);
          medias = (res.data && res.data.medias) || [];
          hasMore = Boolean(res.data && res.data.has_more);
          const items = medias
            .map(function (it) {
              return mapVideoCard(it, {
                aid: String(it.id || it.aid || ""),
                favId: isOwned ? mediaId : "",
                removable: isOwned,
              });
            })
            .filter(Boolean);
          return { items: items, hasMore: hasMore, nextCursor: String(page + 1), subTabs: subTabs };
        }
        const items = medias.map(function (it) { return mapVideoCard(it); }).filter(Boolean);
        return { items: items, hasMore: hasMore, nextCursor: String(page + 1), subTabs: subTabs };
      }

      if (ch === "watchlater") {
        if (!auth.loggedIn) return { items: [], hasMore: false, needLogin: true };
        const filters = p.filters || {};
        const status = String(filters.status || "all");
        const js = await apiGet("https://api.bilibili.com/x/v2/history/toview/web");
        const raw = (js.data && js.data.list) || [];
        const items = raw
          .filter(function (it) {
            const prog = parseInt(it.progress || 0, 10) || 0;
            const dur = parseInt(it.duration || 0, 10) || 0;
            const finished = prog < 0 || (dur > 0 && prog >= dur - 3);
            if (status === "unfinished") return !finished;
            if (status === "finished") return finished;
            return true;
          })
          .map(function (it) {
            const prog = parseInt(it.progress || 0, 10) || 0;
            return mapVideoCard(it, {
              aid: String(it.aid || ""),
              resumePositionSec: prog > 0 ? prog : 0,
              progressText: prog < 0 ? "已看完" : prog > 0 ? "看到 " + fmtDur(prog) : "",
              removable: true,
            });
          })
          .filter(Boolean);
        return { items: items, hasMore: false };
      }

      if (ch === "bangumi_follow") {
        if (!auth.loggedIn) return { items: [], hasMore: false, needLogin: true };
        const user = await fetchCurrentUser(false);
        const uid = user.uid || auth.uid;
        if (!uid) return { items: [], hasMore: false, needLogin: true };
        const filters = p.filters || {};
        const fType = String(filters.type || "1");
        const fStatus = String(filters.status || "0");
        const js = await apiGet("https://api.bilibili.com/x/space/bangumi/follow/list", {
          vmid: uid,
          type: fType,
          follow_status: fStatus,
          pn: String(page),
          ps: "20",
        });
        const list = (js.data && js.data.list) || [];
        const seenSeasons = Object.create(null);
        const items = [];
        for (let i = 0; i < list.length; i++) {
          const b = list[i];
          if (!b || !b.season_id) continue;
          const sid = String(b.season_id);
          if (seenSeasons[sid]) continue;
          seenSeasons[sid] = true;
          items.push({
            id: "pgc:ss" + sid,
            kind: "bangumi",
            title: cleanText(b.title || ""),
            cover: posterUrl(b.cover || ""),
            badge: cleanText(b.badge || ""),
            progressText: cleanText(b.progress || (b.new_ep && b.new_ep.index_show) || ""),
            viewText: cleanText((b.new_ep && b.new_ep.index_show) || ""),
          });
        }
        const total = parseInt((js.data && js.data.total) || 0, 10) || 0;
        return {
          items: items,
          hasMore: page * 20 < total,
          nextCursor: String(page + 1),
        };
      }

      return { items: [], hasMore: false };
    },

    async search(payload) {
      const p = payload || {};
      const mode = String(p.mode || "search");

      if (mode === "hotwords") {
        try {
          const js = await apiGet("https://s.search.bilibili.com/main/hotword");
          const list = Array.isArray(js.list) ? js.list : ((js.data && js.data.list) || []);
          const hotwords = list.slice(0, 16).map(function (h) {
            return {
              keyword: cleanText(h.keyword || h.show_name || ""),
              showName: cleanText(h.show_name || h.keyword || ""),
              icon: absHttps(h.icon || ""),
            };
          }).filter(function (h) { return Boolean(h.keyword); });
          return { hotwords: hotwords, items: [], authors: [], hasMore: false };
        } catch (_) {
          return { hotwords: [], items: [], authors: [], hasMore: false };
        }
      }

      if (mode === "suggest") {
        const term = String(p.keyword || "").trim();
        if (!term) return { suggestions: [], items: [], authors: [], hasMore: false };
        try {
          const js = await apiGet("https://s.search.bilibili.com/main/suggest", {
            term: term,
            main_ver: "v1",
          });
          const tag = (js.result && Array.isArray(js.result.tag)) ? js.result.tag : [];
          const suggestions = tag.slice(0, 10).map(function (t) {
            return cleanText(t.value || t.name || "");
          }).filter(Boolean);
          return { suggestions: suggestions, items: [], authors: [], hasMore: false };
        } catch (_) {
          return { suggestions: [], items: [], authors: [], hasMore: false };
        }
      }

      const kw = String(p.keyword || "").trim();
      const tab = String(p.tab || "video");
      const page = Math.max(1, parseInt(p.page || 1, 10) || 1);
      const filters = p.filters || {};
      if (!kw) return { items: [], authors: [], hasMore: false };

      if (page === 1) {
        const direct = await parseDirectTarget(kw);
        if (direct) return { items: [], authors: [], hasMore: false, directOpen: direct };
      }

      if (tab === "user") {
        const params = {
          search_type: "bili_user",
          keyword: kw,
          page: String(page),
          web_location: "1550101",
        };
        const uo = String(filters.userOrder || "0");
        if (uo === "fans_desc") { params.order = "fans"; params.order_sort = "0"; }
        else if (uo === "fans_asc") { params.order = "fans"; params.order_sort = "1"; }
        else if (uo === "level_desc") { params.order = "level"; params.order_sort = "0"; }
        if (filters.userType && filters.userType !== "0") {
          params.user_type = String(filters.userType);
        }
        const js = await wbiGet("https://api.bilibili.com/x/web-interface/wbi/search/type", params);
        const res = (js.data && js.data.result) || [];
        const authors = res.map(function (u) {
          return {
            id: String(u.mid || ""),
            name: cleanText(u.uname || ""),
            avatar: avatarUrl(u.upic || ""),
            fansText: fmtCount(u.fans || 0) + " 粉丝",
            videosText: (u.videos || 0) + " 视频",
            bio: cleanText(u.usign || ""),
          };
        });
        const numPages = parseInt((js.data && js.data.numPages) || 0, 10) || 1;
        return { items: [], authors: authors, hasMore: page < numPages };
      }

      if (tab === "bangumi" || tab === "ft") {
        const js = await wbiGet("https://api.bilibili.com/x/web-interface/wbi/search/type", {
          search_type: tab === "ft" ? "media_ft" : "media_bangumi",
          keyword: kw,
          page: String(page),
          web_location: "1550101",
        });
        const res = (js.data && js.data.result) || [];
        const items = res.map(mapBangumiCard).filter(Boolean);
        const numPages = parseInt((js.data && js.data.numPages) || 0, 10) || 1;
        return { items: items, authors: [], hasMore: page < numPages };
      }

      const params = {
        search_type: "video",
        keyword: kw,
        page: String(page),
        web_location: "1550101",
      };
      if (filters.order && filters.order !== "totalrank") params.order = String(filters.order);
      if (filters.duration && filters.duration !== "0") params.duration = String(filters.duration);
      if (filters.tids && filters.tids !== "0") params.tids = String(filters.tids);
      const pubDays = parseInt(filters.pubtime || "0", 10) || 0;
      if (pubDays > 0) {
        const nowSec = Math.floor(Date.now() / 1000);
        params.pubtime_begin_s = String(nowSec - pubDays * 86400);
        params.pubtime_end_s = String(nowSec);
      }
      const js = await wbiGet("https://api.bilibili.com/x/web-interface/wbi/search/type", params);
      const res = (js.data && js.data.result) || [];
      const items = res.map(function (it) { return mapVideoCard(it); }).filter(Boolean);
      const numPages = parseInt((js.data && js.data.numPages) || 0, 10) || 1;
      return { items: items, authors: [], hasMore: page < numPages };
    },

    async detail(payload) {
      const rawId = String((payload && payload.id) || "").trim();
      const auth = getAuthMeta();

      if (rawId.startsWith("pgc:")) {
        const token = rawId.slice(4);
        const q = token.startsWith("ep")
          ? { ep_id: token.slice(2) }
          : { season_id: token.replace(/^ss/i, "") };
        const js = await apiGet("https://api.bilibili.com/pgc/view/web/season", q);
        const r = js.result || js.data || {};
        if (!r.season_id) Host.raise("NOT_FOUND", "番剧信息加载失败");
        const rawEps = Array.isArray(r.episodes) ? r.episodes : [];
        const firstEp = rawEps.length > 0 ? rawEps[0] : null;
        const eps = rawEps.map(function (ep, idx) {
          return {
            episodeId: String(ep.cid || ep.id || idx),
            aid: ep.aid ? String(ep.aid) : "",
            bvid: ep.bvid ? String(ep.bvid) : "",
            name: cleanText(ep.long_title ? ep.title + " " + ep.long_title : ep.title || "第" + (idx + 1) + "话"),
            index: idx,
            playData: "pgc|" + (ep.aid || 0) + "|" + (ep.cid || 0) + "|" + (ep.id || 0) + "|" + (ep.bvid || ""),
            durationSec: ep.duration ? Math.floor(Number(ep.duration) / 1000) : 0,
            cover: coverUrl(ep.cover || ""),
            badge: ep.badge || "",
          };
        });
        const related = (r.season_id ? [] : []).concat([]);
        const stat = r.stat || {};
        return {
          id: "pgc:ss" + r.season_id,
          kind: "bangumi",
          aid: firstEp && firstEp.aid ? String(firstEp.aid) : "",
          bvid: firstEp && firstEp.bvid ? String(firstEp.bvid) : "",
          cid: eps.length > 0 ? String(eps[0].episodeId) : "",
          seasonId: String(r.season_id),
          title: cleanText(r.title || ""),
          cover: posterUrl(r.cover || ""),
          synopsis: cleanText(r.evaluate || ""),
          timeText: cleanText((r.publish && r.publish.release_date_show) || ""),
          viewText: fmtCount(stat.views || 0),
          danmakuText: fmtCount(stat.danmakus || 0),
          likeText: fmtCount(stat.likes || 0),
          tags: Array.isArray(r.styles) ? r.styles.slice(0, 8) : [],
          episodes: eps,
          related: related,
          shareUrl: "https://www.bilibili.com/bangumi/play/ss" + r.season_id,
          supportsDanmakuSend: true,
          supportsCommentPost: Boolean(firstEp && firstEp.aid),
          supportsAiSummary: false,
          bangumiFollowed: Boolean(r.user_status && r.user_status.follow === 1),
          actions: {
            liked: false,
            coined: 0,
            favorited: false,
            watchlater: false,
            followed: Boolean(r.user_status && r.user_status.follow === 1),
          },
        };
      }

      const viewParam = /^av\d+$/i.test(rawId) ? { aid: rawId.slice(2) } : { bvid: rawId };
      const js = await apiGet("https://api.bilibili.com/x/web-interface/view/detail", viewParam);
      const data = js.data || {};
      const v = data.View || data;
      if (!v || !v.aid) Host.raise("NOT_FOUND", "视频详情加载失败: " + rawId);

      const aid = String(v.aid);
      const bvid = String(v.bvid || rawId);
      const primaryCid = String(v.cid || (v.pages && v.pages[0] && v.pages[0].cid) || "");
      const stat = v.stat || {};
      const card = data.Card || {};
      const owner = v.owner || {};
      const pages = Array.isArray(v.pages) && v.pages.length > 0
        ? v.pages
        : [{ cid: v.cid, part: v.title || "正片", duration: v.duration }];

      const episodes = pages.map(function (pg, idx) {
        return {
          episodeId: String(pg.cid),
          name: cleanText(pg.part || "P" + (idx + 1)),
          index: idx,
          playData: "ugc|" + aid + "|" + pg.cid + "|" + bvid,
          durationSec: parseInt(pg.duration || 0, 10) || 0,
        };
      });

      const collections = [];
      if (v.ugc_season && Array.isArray(v.ugc_season.sections)) {
        const sections = v.ugc_season.sections;
        for (let s = 0; s < sections.length; s++) {
          const sec = sections[s];
          const secEps = Array.isArray(sec.episodes) ? sec.episodes : [];
          if (secEps.length === 0) continue;
          collections.push({
            id: String(sec.id || v.ugc_season.id || s),
            title: cleanText(
              sections.length > 1 && sec.title
                ? (v.ugc_season.title || "合集") + " · " + sec.title
                : (v.ugc_season.title || sec.title || "视频合集")
            ),
            count: secEps.length,
            episodes: secEps.map(function (se, idx) {
              const epArc = se.arc || {};
              return {
                episodeId: String(se.cid || (se.page && se.page.cid) || idx),
                bvid: String(se.bvid || ""),
                name: cleanText(se.title || epArc.title || "P" + (idx + 1)),
                index: idx,
                playData: "ugc|" + (se.aid || epArc.aid || aid) + "|" + (se.cid || (se.page && se.page.cid) || 0) + "|" + (se.bvid || ""),
                durationSec: parseInt((se.page && se.page.duration) || epArc.duration || 0, 10) || 0,
                cover: coverUrl(epArc.pic || ""),
              };
            }),
          });
        }
      }

      const related = (Array.isArray(data.Related) ? data.Related : [])
        .slice(0, 16)
        .map(function (it) { return mapVideoCard(it); })
        .filter(Boolean);

      const tags = (Array.isArray(data.Tags) ? data.Tags : [])
        .slice(0, 8)
        .map(function (t) { return cleanText(t.tag_name || ""); })
        .filter(Boolean);

      const actions = {
        liked: false,
        coined: 0,
        favorited: false,
        watchlater: false,
        followed: Boolean(card.following),
      };

      const chapters = [];
      let onlineText = "";
      try {
        const cookie = await ensureCookie();
        const hdrs = { "User-Agent": UA, Referer: REFERER, Origin: ORIGIN, Cookie: cookie };
        const playUgcBase = { avid: aid, cid: primaryCid, qn: "127", fnver: "0", fnval: "4048", fourk: "1" };
        if (!auth.loggedIn) playUgcBase.try_look = "1";
        let hasCachedPlay = false;
        try {
          hasCachedPlay = Boolean(
            Host.cache.get("bili_comm:playurl:" + primaryCid) ||
            Host.cache.get("bili_comm:play_inflight:" + primaryCid)
          );
        } catch (_) {}
        const reqs = [
          {
            url: "https://api.bilibili.com/x/player/wbi/v2",
            method: "GET",
            params: await wbiSign({ bvid: bvid, cid: primaryCid }),
            headers: hdrs,
            timeout: 2.0,
          },
          {
            url: "https://api.bilibili.com/x/player/online/total",
            method: "GET",
            params: { bvid: bvid, cid: primaryCid },
            headers: hdrs,
            timeout: 1.5,
          },
        ];
        let playReqIdx = -1;
        if (!hasCachedPlay) {
          playReqIdx = reqs.length;
          reqs.push({
            url: "https://api.bilibili.com/x/player/wbi/playurl",
            method: "GET",
            params: await wbiSign(playUgcBase),
            headers: hdrs,
            timeout: 4.0,
          });
        }
        let relReqIdx = -1;
        if (auth.loggedIn) {
          relReqIdx = reqs.length;
          reqs.push({
            url: "https://api.bilibili.com/x/web-interface/archive/relation",
            method: "GET",
            params: { bvid: bvid },
            headers: hdrs,
            timeout: 1.5,
          });
        }
        const batch = await Host.http.batch(reqs, reqs.length);
        if (batch[0] && batch[0].ok && batch[0].response) {
          const pData = ((batch[0].response.json() || {}).data) || {};
          try {
            Host.cache.set("bili_comm:pinfo:" + primaryCid, pData, 120);
          } catch (_) {}
          const vps = Array.isArray(pData.view_points) ? pData.view_points : [];
          for (let i = 0; i < vps.length; i++) {
            const vp = vps[i];
            if (!vp || vp.type !== 2) continue;
            chapters.push({
              title: cleanText(vp.content || ""),
              fromSec: parseInt(vp.from || 0, 10) || 0,
              toSec: parseInt(vp.to || 0, 10) || 0,
              imgUrl: absHttps(vp.imgUrl || ""),
            });
          }
        }
        if (batch[1] && batch[1].ok && batch[1].response) {
          const oData = ((batch[1].response.json() || {}).data) || {};
          if (oData.total) onlineText = String(oData.total).trim();
        }
        if (playReqIdx >= 0 && batch[playReqIdx] && batch[playReqIdx].ok && batch[playReqIdx].response) {
          const playJson = batch[playReqIdx].response.json() || {};
          const playRoot = playJson.data || playJson.result || {};
          const hasDash = playRoot.dash && Array.isArray(playRoot.dash.video) && playRoot.dash.video.length > 0;
          const hasDurl = Array.isArray(playRoot.durl) && playRoot.durl.length > 0;
          if (playJson.code === 0 && (hasDash || hasDurl)) {
            try {
              Host.cache.set("bili_comm:playurl:" + primaryCid, playJson, 45);
            } catch (_) {}
          }
        }
        if (relReqIdx >= 0 && batch[relReqIdx] && batch[relReqIdx].ok && batch[relReqIdx].response) {
          const rel = ((batch[relReqIdx].response.json() || {}).data) || {};
          actions.liked = Boolean(rel.like);
          actions.coined = parseInt(rel.coin || 0, 10) || 0;
          actions.favorited = Boolean(rel.fav || rel.season_fav);
          actions.watchlater = Boolean(rel.watch_later);
        }
      } catch (_) {}

      return {
        id: bvid,
        kind: "video",
        aid: aid,
        bvid: bvid,
        cid: primaryCid,
        title: cleanText(v.title || bvid),
        cover: coverUrl(v.pic || ""),
        synopsis: cleanText(v.desc || ""),
        timeText: fmtTime(v.pubdate || 0),
        viewText: fmtCount(stat.view || 0),
        danmakuText: fmtCount(stat.danmaku || 0),
        onlineText: onlineText,
        likeText: fmtCount(stat.like || 0),
        coinText: fmtCount(stat.coin || 0),
        favText: fmtCount(stat.favorite || 0),
        tags: tags,
        author: {
          id: String(owner.mid || ""),
          name: cleanText(owner.name || ""),
          avatar: avatarUrl(owner.face || ""),
          fansText: card.follower ? fmtCount(card.follower) + " 粉丝" : "",
          followed: actions.followed,
        },
        episodes: episodes,
        collections: collections,
        chapters: chapters,
        related: related,
        shareUrl: "https://www.bilibili.com/video/" + bvid,
        supportsDanmakuSend: true,
        supportsCommentPost: true,
        supportsAiSummary: Boolean(bvid && primaryCid && owner.mid),
        actions: actions,
      };
    },

    async play(payload) {
      const raw = String((payload && payload.playData) || "").trim();
      const parts = raw.split("|");
      const mode = parts[0] === "pgc" ? "pgc" : "ugc";
      const aid = mode === "pgc" ? parts[1] : parts[1] || parts[0];
      const cid = mode === "pgc" ? parts[2] : parts[2] || parts[1];
      const epId = mode === "pgc" ? parts[3] : "";
      const bvid = mode === "pgc" ? parts[4] || "" : parts[3] || "";
      const durationSec = parseInt((payload && payload.durationSec) || 0, 10) || 0;
      if (!cid || !/^\d+$/.test(String(cid))) {
        Host.raise("INVALID_PLAY_DATA", "无效的播放参数: " + raw);
      }

      const auth = getAuthMeta();
      const playHeaders = { Referer: REFERER, Origin: ORIGIN, "User-Agent": UA };
      if (auth.cookie) playHeaders.Cookie = auth.cookie;

      const cachedPinfo = Host.cache.get("bili_comm:pinfo:" + cid);
      let playerInfoData = cachedPinfo && typeof cachedPinfo === "object" ? cachedPinfo : null;
      let dashResp = {};
      let mp4Resp = {};
      if (mode === "pgc") {
        const q = { cid: cid, qn: "120", fnver: "0", fnval: "4048", fourk: "1" };
        if (!auth.loggedIn) q.try_look = "1";
        if (epId) q.ep_id = epId;
        if (aid) q.avid = aid;
        dashResp = await apiGet("https://api.bilibili.com/pgc/player/web/playurl", q);
        let pgcDashVideos = (((dashResp.result && dashResp.result.video_info) || dashResp.data || dashResp.result || {}).dash || {}).video || [];
        if (!Array.isArray(pgcDashVideos) || pgcDashVideos.length === 0) {
          const v2Resp = await apiGet("https://api.bilibili.com/pgc/player/web/v2/playurl", q);
          const v2Videos = (((v2Resp.result && v2Resp.result.video_info) || v2Resp.data || v2Resp.result || {}).dash || {}).video || [];
          if (Array.isArray(v2Videos) && v2Videos.length > 0) {
            dashResp = v2Resp;
            pgcDashVideos = v2Videos;
          }
        }
        if (!Array.isArray(pgcDashVideos) || pgcDashVideos.length === 0) {
          mp4Resp = await apiGet("https://api.bilibili.com/pgc/player/web/playurl", Object.assign({}, q, { qn: "64", fnval: "1" }));
        }
      } else {
        const cachedPlayKey = "bili_comm:playurl:" + cid;
        const cachedPlay = Host.cache.get(cachedPlayKey);
        const hasAid = /^\d+$/.test(String(aid || "")) && Number(aid) > 0;
        const hasBvid = /^BV[0-9A-Za-z]{6,}$/i.test(String(bvid || ""));
        if (cachedPlay && typeof cachedPlay === "object") {
          dashResp = cachedPlay;
          try { Host.cache.del(cachedPlayKey); } catch (_) {}
        } else {
          try { Host.cache.set("bili_comm:play_inflight:" + cid, 1, 15); } catch (_) {}
          const ugcBase = { cid: cid, qn: "127", fnver: "0", fnval: "4048", fourk: "1" };
          if (hasAid) ugcBase.avid = aid;
          else if (hasBvid) ugcBase.bvid = bvid;
          if (!auth.loggedIn) ugcBase.try_look = "1";
          const dashParams = await wbiSign(ugcBase);
          const cookie = await ensureCookie();
          const hdrs = { "User-Agent": UA, Referer: REFERER, Origin: ORIGIN, Cookie: cookie };
          const reqs = [
            { url: "https://api.bilibili.com/x/player/wbi/playurl", method: "GET", params: dashParams, headers: hdrs, timeout: 10 },
          ];
          if (!playerInfoData && (hasBvid || hasAid)) {
            const v2Base = hasBvid ? { bvid: bvid, cid: cid } : { aid: aid, cid: cid };
            reqs.push({ url: "https://api.bilibili.com/x/player/wbi/v2", method: "GET", params: await wbiSign(v2Base), headers: hdrs, timeout: 1.5 });
          }
          const batch = await Host.http.batch(reqs, reqs.length);
          if (batch[0] && batch[0].ok && batch[0].response) dashResp = batch[0].response.json() || {};
          if (dashResp && dashResp.code === -352) {
            Host.cache.del(WBI_CACHE_KEY);
            dashResp = await wbiGet("https://api.bilibili.com/x/player/wbi/playurl", ugcBase);
          }
          if (!playerInfoData && batch[1] && batch[1].ok && batch[1].response) {
            const parsedPinfo = batch[1].response.json() || {};
            playerInfoData = parsedPinfo.data || null;
            if (playerInfoData) {
              try {
                Host.cache.set("bili_comm:pinfo:" + cid, playerInfoData, 120);
              } catch (_) {}
            }
          }
        }
        const ugcDashVideos = (((dashResp.data || dashResp.result || {}).dash || {}).video) || [];
        if (!Array.isArray(ugcDashVideos) || ugcDashVideos.length === 0) {
          const mp4Q = { cid: cid, qn: "64", fnval: "1", platform: "html5" };
          if (hasAid) mp4Q.avid = aid;
          else if (hasBvid) mp4Q.bvid = bvid;
          mp4Resp = await apiGet("https://api.bilibili.com/x/player/playurl", mp4Q);
        }
      }

      const streams = [];
      const seen = Object.create(null);

      // DASH dual-track (high quality + backup CDNs for native Rust failover)
      const dashRoot = (dashResp.result && dashResp.result.video_info) || dashResp.data || dashResp.result || {};
      const dash = dashRoot.dash || {};
      const videos = Array.isArray(dash.video) ? dash.video : [];
      let audioCandidates = Array.isArray(dash.audio) ? dash.audio.slice() : [];
      if (audioCandidates.length === 0 && dash.flac && dash.flac.audio) {
        audioCandidates = [dash.flac.audio];
      }
      if (audioCandidates.length === 0 && dash.dolby && Array.isArray(dash.dolby.audio)) {
        audioCandidates = dash.dolby.audio.slice();
      }
      const audios = audioCandidates.sort(function (a, b) {
        return (parseInt(b.bandwidth || 0, 10) || 0) - (parseInt(a.bandwidth || 0, 10) || 0);
      });
      const bestAudioNode = audios.length > 0 ? audios[0] : null;
      const bestAudio = bestAudioNode ? pickDashUrls(bestAudioNode) : { primary: "", backups: [] };
      const aSb = extractDashSegmentBase(bestAudioNode);

      const sortedV = videos.slice().sort(function (a, b) {
        const qd = (parseInt(b.id || 0, 10) || 0) - (parseInt(a.id || 0, 10) || 0);
        if (qd !== 0) return qd;
        return (parseInt(a.codecid || 99, 10) || 99) - (parseInt(b.codecid || 99, 10) || 99);
      });
      const seenQ = Object.create(null);
      for (let i = 0; i < sortedV.length; i++) {
        const v = sortedV[i];
        const vu = pickDashUrls(v);
        if (!vu.primary || seen[vu.primary]) continue;
        const qn = parseInt(v.id || 0, 10);
        const codec = CODEC_MAP[parseInt(v.codecid || 0, 10)] || null;
        const qKey = qn + "|" + (codec || "");
        if (seenQ[qKey]) continue;
        seenQ[qKey] = true;
        seen[vu.primary] = true;
        const qm = QN_MAP[qn] || { label: (v.height || qn) + "P", quality: parseInt(v.height || 0, 10) || null };
        if (bestAudio.primary) {
          const vSb = extractDashSegmentBase(v);
          const dashMeta = {};
          if (vSb.initRange) dashMeta.videoInitRange = vSb.initRange;
          if (vSb.indexRange) dashMeta.videoIndexRange = vSb.indexRange;
          if (aSb.initRange) dashMeta.audioInitRange = aSb.initRange;
          if (aSb.indexRange) dashMeta.audioIndexRange = aSb.indexRange;
          if (v.codecs) dashMeta.videoCodecs = String(v.codecs);
          if (bestAudioNode && bestAudioNode.codecs) dashMeta.audioCodecs = String(bestAudioNode.codecs);
          if (parseInt(v.bandwidth || 0, 10) > 0) dashMeta.bandwidth = parseInt(v.bandwidth, 10);
          if (bestAudioNode && parseInt(bestAudioNode.bandwidth || 0, 10) > 0) dashMeta.audioBandwidth = parseInt(bestAudioNode.bandwidth, 10);
          if (parseInt(v.width || 0, 10) > 0) dashMeta.width = parseInt(v.width, 10);
          if (parseInt(v.height || 0, 10) > 0) dashMeta.height = parseInt(v.height, 10);
          if (v.frameRate || v.frame_rate) dashMeta.frameRate = String(v.frameRate || v.frame_rate);
          if (parseInt(dash.duration || 0, 10) > 0) dashMeta.durationSec = parseInt(dash.duration, 10);
          const streamObj = {
            label: qm.label + (codec ? " " + codec.toUpperCase() : ""),
            quality: qm.quality,
            codec: codec,
            videoUrl: vu.primary,
            audioUrl: bestAudio.primary,
            backupVideoUrls: vu.backups,
            backupAudioUrls: bestAudio.backups,
            userAgent: UA,
            headers: playHeaders,
          };
          if (Object.keys(dashMeta).length > 0) streamObj.dashMeta = dashMeta;
          streams.push(streamObj);
        } else {
          streams.push({
            label: qm.label + (codec ? " " + codec.toUpperCase() : ""),
            quality: qm.quality,
            codec: codec,
            url: vu.primary,
            backupUrls: vu.backups,
            userAgent: UA,
            headers: playHeaders,
          });
        }
      }

      // Muxed MP4 fallback (only fetched when DASH returned no video streams)
      const mp4Data = mp4Resp.data || mp4Resp.result || {};
      const durl = Array.isArray(mp4Data.durl) ? mp4Data.durl : [];
      if (durl.length > 0 && durl[0].url) {
        const u = String(durl[0].url);
        const backups = Array.isArray(durl[0].backup_url) ? durl[0].backup_url.map(String) : [];
        const qn = parseInt(mp4Data.quality || 64, 10);
        const qm = QN_MAP[qn] || { label: "720P", quality: 720 };
        streams.push({
          label: qm.label + " MP4",
          quality: qm.quality,
          codec: "avc",
          url: u,
          backupUrls: backups,
          userAgent: UA,
          headers: playHeaders,
        });
      }

      if (streams.length === 0) {
        Host.raise("NO_STREAM", "未获取到可播放的视频流，请确认登录态或视频权限 (" + bvid + ")");
      }

      // Subtitles (CC / AI) fetched in parallel with short timeout so playback starts fast
      const subtitles = [];
      try {
        const subList = (playerInfoData && playerInfoData.subtitle && playerInfoData.subtitle.subtitles) || [];
        const subMeta = [];
        const subReqs = [];
        for (let i = 0; i < Math.min(subList.length, 2); i++) {
          const s = subList[i];
          const sUrl = absHttps(s.subtitle_url || "");
          if (!sUrl) continue;
          subMeta.push(s);
          subReqs.push({
            url: sUrl,
            method: "GET",
            headers: { "User-Agent": UA, Referer: REFERER },
            timeout: 0.8,
          });
        }
        if (subReqs.length > 0) {
          const subResps = await Host.http.batch(subReqs, subReqs.length);
          for (let i = 0; i < subResps.length; i++) {
            const entry = subResps[i];
            if (entry && entry.ok && entry.response && entry.response.ok) {
              const vtt = biliJsonSubToVtt(entry.response.json());
              if (vtt) {
                const s = subMeta[i];
                subtitles.push({
                  label: cleanText(s.lan_doc || s.lan || "字幕"),
                  lang: s.lan || "zh",
                  format: "vtt",
                  body: vtt,
                });
              }
            }
          }
        }
      } catch (_) {}

      return {
        streams: streams,
        subtitles: subtitles,
        danmakuTracks: buildDanmakuTracks(cid, durationSec),
      };
    },

    async comments(payload) {
      const p = payload || {};
      const aid = String(p.aid || p.id || "").replace(/^av/i, "").trim();
      const rootId = String(p.rootId || "").trim();
      const sort = p.sort === "time" ? "2" : "3";
      const page = Math.max(1, parseInt(p.page || 1, 10) || 1);
      const cursor = String(p.cursor || "0").trim();
      if (!/^\d+$/.test(aid)) return { items: [], hasMore: false };

      let js;
      let usedLegacy = false;
      if (rootId) {
        js = await apiGet("https://api.bilibili.com/x/v2/reply/reply", {
          type: "1",
          oid: aid,
          root: rootId,
          pn: String(page),
          ps: "20",
        });
      } else {
        const offsetVal = (!cursor || cursor === "0") ? "" : cursor;
        js = await wbiGet("https://api.bilibili.com/x/v2/reply/wbi/main", {
          type: "1",
          oid: aid,
          mode: sort,
          plat: "1",
          web_location: "1315875",
          pagination_str: JSON.stringify({ offset: offsetVal }),
        });
        if (!js.data || !js.data.replies) {
          usedLegacy = true;
          js = await apiGet("https://api.bilibili.com/x/v2/reply", {
            type: "1",
            oid: aid,
            sort: sort === "2" ? "0" : "2",
            pn: String(page),
            ps: "20",
          });
        }
      }
      const rawReplies = (js.data && js.data.replies) || [];
      const upperTop = !rootId && page === 1 && js.data && js.data.upper && js.data.upper.top;
      const replies = upperTop
        ? [upperTop].concat(rawReplies.filter(function (r) { return String(r.rpid_str || r.rpid) !== String(upperTop.rpid_str || upperTop.rpid); }))
        : rawReplies;
      const c = (js.data && js.data.cursor) || {};
      const nextOffset = (c.pagination_reply && c.pagination_reply.next_offset)
        ? String(c.pagination_reply.next_offset)
        : "";
      const hasMore = rootId
        ? replies.length >= 20
        : usedLegacy
          ? replies.length >= 20
          : Boolean(c.is_end === false && (nextOffset || c.next));
      return {
        items: replies.map(function (r, idx) { return mapReplyItem(r, aid, Boolean(upperTop && idx === 0)); }),
        hasMore: hasMore,
        nextCursor: (rootId || usedLegacy) ? String(page + 1) : (nextOffset || (c.next ? String(c.next) : "")),
      };
    },

    async author(payload) {
      const p = payload || {};
      const mid = String(p.id || p.authorId || "").trim();
      const tab = String(p.tab || "videos");
      const order = String(p.order || "pubdate");
      const tid = String(p.tid || "0");
      const kw = String(p.keyword || "").trim();
      const page = Math.max(1, parseInt(p.page || 1, 10) || 1);
      if (!/^\d+$/.test(mid)) Host.raise("INVALID_AUTHOR", "无效的 UP 主 ID");

      const auth = getAuthMeta();
      const authorCacheKey = "bili_comm:author:" + mid;
      let authorMeta = Host.cache.get(authorCacheKey);
      if (!authorMeta || typeof authorMeta !== "object" || !authorMeta.id) {
        const cookie = await ensureCookie();
        const hdrs = { "User-Agent": UA, Referer: "https://space.bilibili.com/" + mid, Cookie: cookie };
        const accParams = Object.assign({ mid: mid, web_location: "1550101" }, SPACE_DM_PARAMS);
        const reqs = [
          { url: "https://api.bilibili.com/x/space/wbi/acc/info", method: "GET", params: await wbiSign(accParams), headers: hdrs, timeout: 10 },
          { url: "https://api.bilibili.com/x/relation/stat", method: "GET", params: { vmid: mid }, headers: hdrs, timeout: 8 },
        ];
        if (auth.loggedIn) {
          reqs.push({ url: "https://api.bilibili.com/x/relation", method: "GET", params: { fid: mid }, headers: hdrs, timeout: 8 });
        }
        const baseResps = await Host.http.batch(reqs, reqs.length);
        let infoData = ((baseResps[0] && baseResps[0].ok && baseResps[0].response && baseResps[0].response.json()) || {}).data || {};
        let statData = ((baseResps[1] && baseResps[1].ok && baseResps[1].response && baseResps[1].response.json()) || {}).data || {};
        const relData = baseResps[2] && baseResps[2].ok && baseResps[2].response ? ((baseResps[2].response.json() || {}).data || {}) : {};
        let archiveCount = 0;

        if (!infoData.name) {
          try {
            const cardJs = await apiGet(
              "https://api.bilibili.com/x/web-interface/card",
              { mid: mid, photo: "true" },
              { Referer: "https://space.bilibili.com/" + mid }
            );
            const cd = (cardJs && cardJs.data) || {};
            const cInfo = cd.card || {};
            if (cInfo.name) {
              infoData = {
                name: cInfo.name,
                face: cInfo.face || infoData.face,
                sign: cInfo.sign || infoData.sign,
              };
            }
            if (!statData.follower && cd.follower !== undefined) {
              statData = Object.assign({}, statData, { follower: cd.follower });
            }
            if (cd.archive_count) archiveCount = parseInt(cd.archive_count, 10) || 0;
          } catch (_) {}
        }

        authorMeta = {
          id: mid,
          name: cleanText(infoData.name || mid),
          avatar: avatarUrl(infoData.face || ""),
          bio: cleanText(infoData.sign || ""),
          fansText: fmtCount(statData.follower || 0) + " 粉丝",
          videosText: archiveCount > 0 ? archiveCount + " 视频" : "",
          followed: Boolean(relData.attribute === 2 || relData.attribute === 6),
        };
        if (infoData.name || statData.follower !== undefined) {
          try {
            Host.cache.set(authorCacheKey, authorMeta, AUTHOR_META_TTL_SEC);
          } catch (_) {}
        }
      } else {
        authorMeta = Object.assign({}, authorMeta);
      }

      if (tab === "collections") {
        const js = await apiGet("https://api.bilibili.com/x/polymer/web-space/seasons_series_list", {
          mid: mid,
          page_num: String(page),
          page_size: "20",
        });
        const lists = (js.data && js.data.items_lists) || {};
        const seasons = Array.isArray(lists.seasons_list) ? lists.seasons_list : [];
        const series = Array.isArray(lists.series_list) ? lists.series_list : [];
        const items = [];
        for (let i = 0; i < seasons.length; i++) {
          const s = seasons[i];
          const meta = s.meta || {};
          const arch = (s.archives && s.archives[0]) || {};
          if (!arch.bvid) continue;
          items.push({
            id: String(arch.bvid),
            kind: "video",
            title: cleanText(meta.name || arch.title || ""),
            cover: coverUrl(meta.cover || arch.pic || ""),
            badge: "合集 · " + (meta.total || 0) + "P",
            authorId: mid,
            authorName: authorMeta.name,
          });
        }
        for (let i = 0; i < series.length; i++) {
          const s = series[i];
          const meta = s.meta || {};
          const arch = (s.archives && s.archives[0]) || {};
          if (!arch.bvid) continue;
          items.push({
            id: String(arch.bvid),
            kind: "video",
            title: cleanText(meta.name || arch.title || ""),
            cover: coverUrl(arch.pic || ""),
            badge: "系列 · " + (meta.total || 0) + "P",
            authorId: mid,
            authorName: authorMeta.name,
          });
        }
        return { author: authorMeta, items: items, hasMore: false, filterGroups: [] };
      }

      if (tab === "dynamics") {
        const js = await apiGet("https://api.bilibili.com/x/polymer/web-dynamic/v1/feed/space", {
          host_mid: mid,
          offset: String(p.cursor || ""),
          features: "itemOpusStyle,listOnlyfans,opusBigCover,onlyfansVote",
        });
        const list = (js.data && js.data.items) || [];
        const items = [];
        for (let i = 0; i < list.length; i++) {
          const entry = list[i];
          const modAuth = (entry.modules && entry.modules.module_author) || {};
          const modDyn = (entry.modules && entry.modules.module_dynamic) || {};
          const arc = modDyn.major && modDyn.major.archive;
          if (!arc || !arc.bvid) continue;
          items.push({
            id: String(arc.bvid),
            kind: "video",
            aid: arc.aid ? String(arc.aid) : "",
            title: cleanText(arc.title || ""),
            cover: coverUrl(arc.cover || ""),
            durationText: String(arc.duration_text || ""),
            authorId: mid,
            authorName: cleanText(modAuth.name || authorMeta.name),
            viewText: (arc.stat && arc.stat.play) || "",
            timeText: cleanText(modAuth.pub_time || ""),
          });
        }
        return {
          author: authorMeta,
          items: items,
          hasMore: Boolean(js.data && js.data.has_more),
          nextCursor: (js.data && js.data.offset) || "",
          filterGroups: [],
        };
      }

      const arcParams = Object.assign(
        {
          mid: mid,
          order: order,
          pn: String(page),
          ps: "20",
          platform: "web",
          special_type: "",
          web_location: "1550101",
        },
        SPACE_DM_PARAMS
      );
      if (tid && tid !== "0") arcParams.tid = tid;
      if (kw) arcParams.keyword = kw;
      const arcResp = await wbiGet(
        "https://api.bilibili.com/x/space/wbi/arc/search",
        arcParams,
        { Referer: "https://space.bilibili.com/" + mid + "/video" }
      );
      const arcData = (arcResp && arcResp.data) || {};
      const vlist = (arcData.list && arcData.list.vlist) || [];
      let items = vlist
        .map(function (v) {
          return mapVideoCard({
            bvid: v.bvid,
            aid: v.aid,
            title: v.title,
            pic: v.pic,
            length: v.length,
            author: v.author,
            mid: v.mid,
            play: v.play,
            video_review: v.video_review,
            created: v.created,
          });
        })
        .filter(Boolean);
      const pageMeta = arcData.page || {};
      const totalCount = parseInt(pageMeta.count || 0, 10) || 0;
      let hasMore = page * 20 < totalCount || items.length >= 20;

      // Fallback when Bilibili anti-bot blocks /x/space/wbi/arc/search (-352 / 412)
      if (items.length === 0 && page === 1 && !kw && (!tid || tid === "0")) {
        const dynJs = await apiGet("https://api.bilibili.com/x/polymer/web-dynamic/v1/feed/space", {
          host_mid: mid,
          offset: "",
          features: "itemOpusStyle,listOnlyfans,opusBigCover,onlyfansVote",
        });
        const dynList = (dynJs && dynJs.data && dynJs.data.items) || [];
        const dynItems = [];
        for (let i = 0; i < dynList.length; i++) {
          const entry = dynList[i];
          const modAuth = (entry.modules && entry.modules.module_author) || {};
          const modDyn = (entry.modules && entry.modules.module_dynamic) || {};
          const arc = modDyn.major && modDyn.major.archive;
          if (!arc || !arc.bvid) continue;
          dynItems.push({
            id: String(arc.bvid),
            kind: "video",
            title: cleanText(arc.title || ""),
            cover: coverUrl(arc.cover || ""),
            durationText: String(arc.duration_text || ""),
            authorId: mid,
            authorName: cleanText(modAuth.name || authorMeta.name),
            viewText: (arc.stat && arc.stat.play) || "",
            timeText: cleanText(modAuth.pub_time || ""),
          });
        }
        if (dynItems.length > 0) {
          items = dynItems;
          hasMore = Boolean(dynJs.data && dynJs.data.has_more);
        } else {
          const ssJs = await apiGet("https://api.bilibili.com/x/polymer/web-space/seasons_series_list", {
            mid: mid,
            page_num: "1",
            page_size: "20",
          });
          const lists = (ssJs && ssJs.data && ssJs.data.items_lists) || {};
          const groups = []
            .concat(Array.isArray(lists.seasons_list) ? lists.seasons_list : [])
            .concat(Array.isArray(lists.series_list) ? lists.series_list : []);
          const seenBv = Object.create(null);
          const ssItems = [];
          for (let g = 0; g < groups.length; g++) {
            const archs = (groups[g] && groups[g].archives) || [];
            for (let a = 0; a < archs.length; a++) {
              const ar = archs[a];
              if (!ar || !ar.bvid || seenBv[ar.bvid]) continue;
              seenBv[ar.bvid] = true;
              ssItems.push(
                mapVideoCard({
                  bvid: ar.bvid,
                  aid: ar.aid,
                  title: ar.title,
                  pic: ar.pic,
                  duration: ar.duration,
                  author: authorMeta.name,
                  mid: mid,
                  play: (ar.stat && ar.stat.view) || 0,
                  created: ar.pubdate || 0,
                })
              );
            }
          }
          items = ssItems.filter(Boolean);
          hasMore = false;
        }
      }

      if (totalCount > 0) authorMeta.videosText = totalCount + " 视频";
      else if (items.length > 0) authorMeta.videosText = items.length + "+ 视频";
      if (items[0] && authorMeta.name === mid) authorMeta.name = items[0].authorName || mid;

      const tlist = (arcData.list && arcData.list.tlist) || {};
      const tKeys = Object.keys(tlist);
      const filterGroups = [];
      if (tKeys.length > 0) {
        const opts = [{ id: "0", name: "全部" }];
        for (let i = 0; i < tKeys.length; i++) {
          const entry = tlist[tKeys[i]];
          if (!entry) continue;
          opts.push({ id: String(entry.tid || tKeys[i]), name: cleanText(entry.name || "") + " (" + (entry.count || 0) + ")" });
        }
        filterGroups.push({ key: "tid", label: "分区", options: opts });
      }

      return {
        author: authorMeta,
        items: items,
        hasMore: hasMore,
        filterGroups: filterGroups,
      };
    },

    async interact(payload) {
      const p = payload || {};
      const action = String(p.action || "").trim();

      // Read-only actions that don't require write CSRF
      if (action === "aiSummary") {
        const bvid = String(p.bvid || "").trim();
        const cid = String(p.cid || "").trim();
        const upMid = String(p.upMid || "").trim();
        if (!bvid || !cid || !upMid) return { ok: false, message: "缺少视频参数" };
        const js = await wbiGet("https://api.bilibili.com/x/web-interface/view/conclusion/get", {
          bvid: bvid,
          cid: cid,
          up_mid: upMid,
        });
        if (!js || js.code !== 0) {
          return { ok: false, message: (js && js.message) || "获取 AI 总结失败" };
        }
        const dCode = js.data && typeof js.data.code === "number" ? js.data.code : 0;
        if (dCode === -1) {
          return { ok: false, message: "该视频暂不支持 AI 总结" };
        }
        if (dCode === 1) {
          return { ok: false, message: "该视频暂无可总结的语音内容" };
        }
        const model = (js.data && js.data.model_result) || {};
        const summary = cleanText(model.summary || "");
        const outline = (Array.isArray(model.outline) ? model.outline : []).map(function (o) {
          return {
            title: cleanText(o.title || ""),
            timestampSec: parseInt(o.timestamp || 0, 10) || 0,
            points: (Array.isArray(o.part_outline) ? o.part_outline : []).map(function (pt) {
              return {
                content: cleanText(pt.content || ""),
                timestampSec: parseInt(pt.timestamp || 0, 10) || 0,
              };
            }),
          };
        });
        return { ok: true, summary: summary, outline: outline };
      }

      if (action === "videoshot") {
        const bvid = String(p.bvid || "").trim();
        const cid = String(p.cid || "").trim();
        if (!bvid || !cid) return { ok: false };
        const js = await apiGet("https://api.bilibili.com/x/player/videoshot", {
          bvid: bvid,
          cid: cid,
          index: "1",
        });
        const d = js.data || {};
        return {
          ok: Array.isArray(d.image) && d.image.length > 0,
          image: (Array.isArray(d.image) ? d.image : []).map(absHttps).filter(Boolean),
          imgXLen: parseInt(d.img_x_len || 10, 10) || 10,
          imgYLen: parseInt(d.img_y_len || 10, 10) || 10,
          imgXSize: parseInt(d.img_x_size || 160, 10) || 160,
          imgYSize: parseInt(d.img_y_size || 90, 10) || 90,
          index: Array.isArray(d.index) ? d.index : [],
        };
      }

      const auth = getAuthMeta();
      if (!auth.loggedIn || !auth.csrf) {
        return { ok: false, needLogin: true, message: "请先在设置或直播模式中登录哔哩哔哩账号" };
      }

      if (action === "listFavFolders") {
        const user = await fetchCurrentUser(false);
        const uid = user.uid || auth.uid;
        const params = { up_mid: uid };
        const rid = String(p.aid || p.rid || "").replace(/^av/i, "").trim();
        if (/^\d+$/.test(rid)) {
          params.type = "2";
          params.rid = rid;
        }
        const js = await apiGet("https://api.bilibili.com/x/v3/fav/folder/created/list-all", params);
        const folders = ((js.data && js.data.list) || []).map(function (f) {
          return {
            id: String(f.id),
            name: cleanText(f.title || "默认收藏夹"),
            count: f.media_count || 0,
            selected: Boolean(f.fav_state === 1),
            isSubscribed: false,
          };
        });
        return { ok: true, folders: folders };
      }

      if (action === "createFavFolder") {
        const title = cleanText(p.title || "");
        if (!title) return { ok: false, message: "收藏夹名称不能为空" };
        const js = await apiPostForm("https://api.bilibili.com/x/v3/fav/folder/add", {
          title: title,
          privacy: p.isPrivate ? "1" : "0",
          csrf: auth.csrf,
        });
        if (js.code !== 0) return postActionResult(js);
        try {
          if (auth.uid) Host.cache.del("bili_comm:fav_folders:" + auth.uid);
        } catch (_) {}
        const d = js.data || {};
        return {
          ok: true,
          folder: {
            id: String(d.id || ""),
            name: cleanText(d.title || title),
            count: 0,
            selected: false,
            isSubscribed: false,
          },
        };
      }

      const aid = String(p.aid || p.id || "").replace(/^av/i, "").trim();
      if (action === "sendDanmaku") {
        const cid = String(p.cid || "").trim();
        const text = String(p.text || "").trim();
        if (!cid || !text) return { ok: false, message: "弹幕内容不能为空" };
        const colorHex = String(p.color || "#FFFFFF").replace(/^#/, "");
        const colorInt = parseInt(colorHex, 16) || 16777215;
        const dmMode = (p.mode === undefined || p.mode === null || p.mode === "") ? 0 : parseInt(p.mode, 10);
        const biliMode = dmMode === 1 ? 5 : dmMode === 2 ? 4 : 1;
        const form = {
          type: "1",
          oid: cid,
          msg: text,
          aid: aid || "0",
          progress: String(Math.max(0, Math.round(Number(p.timeSec || 0) * 1000))),
          color: String(colorInt),
          fontsize: String(p.fontSize || 25),
          pool: "0",
          mode: String(biliMode),
          rnd: String(Date.now() * 1000),
          csrf: auth.csrf,
        };
        if (p.bvid) form.bvid = String(p.bvid);
        const wbiQuery = await wbiSign({ web_location: "1315873" });
        const js = await apiPostForm("https://api.bilibili.com/x/v2/dm/post", form, wbiQuery);
        return postActionResult(js);
      }
      if (action === "postComment") {
        const text = String(p.text || "").trim();
        if (!aid || !text) return { ok: false, message: "评论内容不能为空" };
        const form = { type: "1", oid: aid, message: text, plat: "1", csrf: auth.csrf };
        if (p.rootId) form.root = String(p.rootId);
        if (p.parentId) form.parent = String(p.parentId);
        const js = await apiPostForm("https://api.bilibili.com/x/v2/reply/add", form);
        const out = postActionResult(js);
        if (out.ok && js.data && js.data.reply) {
          out.reply = mapReplyItem(js.data.reply, aid, false);
        }
        return out;
      }
      if (action === "likeComment") {
        const rpid = String(p.rpid || "").trim();
        if (!aid || !rpid) return { ok: false };
        const js = await apiPostForm("https://api.bilibili.com/x/v2/reply/action", {
          type: "1",
          oid: aid,
          rpid: rpid,
          action: p.active ? "1" : "0",
          csrf: auth.csrf,
        });
        return postActionResult(js);
      }
      if (action === "deleteHistory") {
        const kid = String(p.historyKey || "").trim();
        if (!kid) return { ok: false };
        const js = await apiPostForm("https://api.bilibili.com/x/v2/history/delete", {
          kid: kid,
          csrf: auth.csrf,
        });
        return postActionResult(js);
      }
      if (action === "removeWatchlater") {
        const js = await apiPostForm("https://api.bilibili.com/x/v2/history/toview/del", {
          aid: aid,
          csrf: auth.csrf,
        });
        return postActionResult(js);
      }
      if (action === "clearWatchlater") {
        const js = await apiPostForm("https://api.bilibili.com/x/v2/history/toview/clear", {
          csrf: auth.csrf,
        });
        return postActionResult(js);
      }
      if (action === "unfavorite") {
        const fid = String(p.folderId || "").trim();
        if (!aid || !fid) return { ok: false };
        const js = await apiPostForm("https://api.bilibili.com/x/v3/fav/resource/deal", {
          rid: aid,
          type: "2",
          del_media_ids: fid,
          csrf: auth.csrf,
        });
        if (js && js.code === 0 && auth.uid) {
          try {
            Host.cache.del("bili_comm:fav_folders:" + auth.uid);
          } catch (_) {}
        }
        return postActionResult(js);
      }
      if (action === "followBangumi") {
        const sid = String(p.seasonId || "").trim();
        if (!sid) return { ok: false };
        const url = p.active
          ? "https://api.bilibili.com/pgc/web/follow/add"
          : "https://api.bilibili.com/pgc/web/follow/del";
        const js = await apiPostForm(url, { season_id: sid, csrf: auth.csrf });
        return postActionResult(js);
      }
      if (action === "like") {
        const active = Boolean(p.active);
        const js = await apiPostForm("https://api.bilibili.com/x/web-interface/archive/like", {
          aid: aid,
          like: active ? "1" : "2",
          csrf: auth.csrf,
        });
        if (js && js.code === 65006 && active) {
          return { ok: true, message: js.message || "" };
        }
        return postActionResult(js);
      }
      if (action === "coin") {
        const mult = parseInt(p.multiply || 1, 10) === 2 ? 2 : 1;
        const selectLike = p.selectLike === false ? "0" : "1";
        const js = await apiPostForm("https://api.bilibili.com/x/web-interface/coin/add", {
          aid: aid,
          multiply: String(mult),
          select_like: selectLike,
          csrf: auth.csrf,
        });
        return postActionResult(js);
      }
      if (action === "triple") {
        const js = await apiPostForm("https://api.bilibili.com/x/web-interface/archive/like/triple", {
          aid: aid,
          csrf: auth.csrf,
        });
        return Object.assign(postActionResult(js), { data: (js && js.data) || null });
      }
      if (action === "favorite") {
        const form = {
          rid: aid,
          type: "2",
          csrf: auth.csrf,
        };
        if (p.addFolderIds && p.addFolderIds.length > 0) form.add_media_ids = p.addFolderIds.join(",");
        if (p.delFolderIds && p.delFolderIds.length > 0) form.del_media_ids = p.delFolderIds.join(",");
        const js = await apiPostForm("https://api.bilibili.com/x/v3/fav/resource/deal", form);
        if (js && js.code === 0 && auth.uid) {
          try {
            Host.cache.del("bili_comm:fav_folders:" + auth.uid);
          } catch (_) {}
        }
        return postActionResult(js);
      }
      if (action === "watchlater") {
        const url = p.remove
          ? "https://api.bilibili.com/x/v2/history/toview/del"
          : "https://api.bilibili.com/x/v2/history/toview/add";
        const js = await apiPostForm(url, { aid: aid, csrf: auth.csrf });
        return postActionResult(js);
      }
      if (action === "follow") {
        const fid = String(p.authorId || p.fid || "").trim();
        const js = await apiPostForm("https://api.bilibili.com/x/relation/modify", {
          fid: fid,
          act: p.active ? "1" : "2",
          re_src: "11",
          csrf: auth.csrf,
        });
        if (js.code === 0 && fid) {
          try {
            Host.cache.del("bili_comm:author:" + fid);
          } catch (_) {}
        }
        return postActionResult(js);
      }
      return { ok: false, message: "不支持的操作: " + action };
    },

    async reportProgress(payload) {
      const p = payload || {};
      const auth = getAuthMeta();
      if (!auth.loggedIn || !auth.csrf) return { ok: false };
      const aid = String(p.aid || "").replace(/^av/i, "").trim();
      const cid = String(p.cid || p.episodeId || "").trim();
      const epid = String(p.epid || p.epId || "").trim();
      const seasonId = String(p.seasonId || p.sid || "").trim();
      const isPgc = p.type === "4" || Boolean(epid || seasonId);
      const progress = Math.max(0, Math.floor(Number(p.progressSec || 0)));
      if (!/^\d+$/.test(aid) || !/^\d+$/.test(cid)) return { ok: false };
      const form = {
        aid: aid,
        cid: cid,
        progress: String(progress),
        type: isPgc ? "4" : "3",
        csrf: auth.csrf,
      };
      if (isPgc) {
        if (epid) form.epid = epid;
        if (seasonId) form.sid = seasonId;
      }
      const js = await apiPostForm("https://api.bilibili.com/x/v2/history/report", form);
      return postActionResult(js);
    },
  };
})();
