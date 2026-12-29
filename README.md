# miovid-sources

MioVid 官方订阅协议（`miovid.manifest/v1`）的点播源示例与社区兼容迁移仓库，提供可跨 Windows / macOS / Linux / Android 运行的原生 `script_js`、`t4`、`cms` 与 `playlist`（IPTV）订阅清单。

## 在 MioVid 中导入

在 MioVid 中打开 **订阅管理 → 添加订阅**，填入订阅地址：

```text
https://raw.githubusercontent.com/qqgg88/miovid-sources/main/manifest.json
```

GitHub raw 打不开时用这个加速地址：

```text
https://gh-proxy.org/https://raw.githubusercontent.com/qqgg88/miovid-sources/main/manifest.json
```

> 本地调试时，也可直接在 MioVid 中导入本仓库的 [manifest.json](./manifest.json)。

## 源来源与移植说明

本仓库不单独罗列具体影视站点清单，所有内置源均移植或整理自以下开源社区配置与规则生态，并统一重写为 MioVid 协议与沙盒接口：

### 上游配置参考来源

| 来源仓库 / 项目 | 完整链接 | 说明 |
| :--- | :--- | :--- |
| [wliqi495-create/jaychou123](https://github.com/wliqi495-create/jaychou123) | `https://raw.githubusercontent.com/wliqi495-create/jaychou123/refs/heads/main/yingshi/test1.json` | 主要 Python Spider、T4 与部分 CMS 源移植来源 |
| [qist/tvbox](https://github.com/qist/tvbox) | `https://raw.githubusercontent.com/qist/tvbox/master/fty.json` | TVBox 社区配置参考来源 |
| [Bright Harbor](https://bright-harbor.pages.dev/) | `https://bright-harbor.pages.dev/v1/tvbox.json` | TVBox 社区配置参考来源 |
| [fangkuia/XPTV](https://github.com/fangkuia/XPTV) | `https://raw.githubusercontent.com/fangkuia/XPTV/refs/heads/main/VOD/TV.json` | XPTV 点播源配置参考来源 |
| [Yswag/xptv-extensions](https://github.com/Yswag/xptv-extensions) | `https://github.com/Yswag/xptv-extensions` | XPTV 扩展脚本规则参考来源（由 `fangkuia/XPTV` 配置引用） |
| [git8477/wexfnw](https://github.com/git8477/wexfnw) | `https://raw.githubusercontent.com/git8477/wexfnw/refs/heads/main/index.js.md5` | CatVodOpen 社区配置与 JS 规则参考来源 |
| [margbug01/MyDouyin](https://github.com/margbug01/MyDouyin) | `https://github.com/margbug01/MyDouyin` | 部分点播插件与接口规则参考来源 |
| [fiihxrt/cat](https://github.com/fiihxrt/cat) | `https://github.com/fiihxrt/cat` | CatVod 点播与网盘规则参考来源 |
| [DataShare-duo/IPTV-Source](https://github.com/DataShare-duo/IPTV-Source) | `https://raw.githubusercontent.com/DataShare-duo/IPTV-Source/main/movie_live.m3u` | IPTV 直播 M3U 播放列表来源（`movie_live.m3u`） |

- **移植与重写方式**：
  - 将原本依赖 Python 运行时、本地 HTTP 代理与 `BeautifulSoup` / `PyQuery` 的爬虫规则，重写为无外部依赖的单文件 QuickJS `script_js` 插件（通过 `Host.http`、`Host.html`、`Host.crypto`、`Host.codec` 与 `Host.text` 原生桥接运行）。
  - 保留原有 `drpy` 选择器链路（`Host.html.pdfa` / `pdfh` / `pd`）与标准 `cms` / `t4` 声明式配置，配合 `adRules` 完成 HLS 广告切片净化。

> 如果想学习如何从零编写 MioVid 点播源、直播扩展或将这些社区规则迁移到 MioVid，请访问 [MioVid 官方文档](https://miovid.github.io/docs/)。

## 目录结构

- [manifest.json](./manifest.json)：`miovid.manifest/v1` 订阅入口文件
- [live/](./live/)：直播弹幕互动附加订阅清单（`live/manifest.json`）与各平台发弹幕脚本（`live/danmaku/*.js`）
- [scripts/](./scripts/)：原生 QuickJS 点播与直播插件脚本源码（单文件 `.js`）
- [sdk/miovid-sdk.d.ts](./sdk/miovid-sdk.d.ts)：MioVid `Host` 沙盒 TypeScript 类型定义（供开发新插件补全与校验）
- [tools/check_manifest.py](./tools/check_manifest.py)：清单校验与接口测活工具
- [tools/check_health.mjs](./tools/check_health.mjs)：基于 Node/QuickJS 沙盒的 `script_js` 点播与直播插件端到端测活脚本

## 开发与校验

```bash
# 校验 manifest.json 与本地脚本引用
python tools/check_manifest.py

# 额外探测远端 CMS/T4 站点连通性
python tools/check_manifest.py --probe

# 端到端测活指定 script_js 点播或直播插件
node tools/check_health.mjs --only=hongguo-js,ysp-live-js
```

## 扩展能力支持（点播弹幕与 `http_api`）

MioVid Manifest v1 采用 **`driver`（执行方式）× `capabilities`（提供能力）** 正交模型，并支持向前兼容扩展：

1. **独立的声明式弹幕源（`driver: "http_api"`）**：可在 `manifest.json` 的 `items` 中追加 `"capabilities": ["danmaku"]` 与 `"danmaku": { "protocol": "dandanplay", "priority": 100, "autoMatch": true }`，无需编写 JS 脚本即可对接 DandanPlay / 自建 `danmu_api`。
2. **随片自带时间轴弹幕（`play()` 多轨返回）**：`script_js` 插件可在 `play()` 返回对象中附加 `danmakuTracks` 数组及 `skip: { intro, outro, segments }`；详见 [sdk/miovid-sdk.d.ts](./sdk/miovid-sdk.d.ts)。
3. **自定义脚本弹幕源（`driver: "script_js"`）**：声明 `"capabilities": ["danmaku"]` 的脚本可按需实现 `searchDanmaku` / `getDanmaku`。

## 直播弹幕互动附加订阅（`live/manifest.json`）

> **重要说明**：[live/manifest.json](./live/manifest.json) **本身不包含任何直播拉流源，不能单独用来看直播**。它基于 MioVid 通用 `attach` 附加协议（`capabilities: ["addon"]`），**需要配合 Angel Live 等直播插件订阅一起使用**，用来给已安装的直播平台扩展**发弹幕**功能，并为原插件未内置登录流程的平台补齐网页登录 / 手动 Cookie 入口（不搬运第三方插件包，保留原插件自动更新）。

### 订阅地址

```text
https://raw.githubusercontent.com/qqgg88/miovid-sources/main/live/manifest.json
```

GitHub raw 打不开时使用加速地址：

```text
https://gh-proxy.org/https://raw.githubusercontent.com/qqgg88/miovid-sources/main/live/manifest.json
```

### 使用步骤

1. 先在 MioVid 中导入并安装 **Angel Live 直播插件订阅**（如包含哔哩哔哩、抖音、虎牙、斗鱼、快手、小红书等直播平台插件）。
2. 打开 **设置 → 扩展订阅 → 添加订阅**，填入上方 `live/manifest.json` 地址并确认导入。
3. 打开 **设置 → 平台登录**，登录需要发弹幕的平台账号，进入直播间即可发送弹幕。
   - **版本要求**：需要包含通用 `attach` 附加协议与 `Host.webview.eval` 能力的 MioVid 版本（旧版本会按 `Must-Ignore` 安全忽略，不会影响原有功能）。
   - **登录说明**：原插件自带登录的平台沿用原登录态；原插件未提供登录流程的平台（YouTube、虎牙、网易CC、YY直播、企鹅体育）会由本订阅自动补齐「网页登录 + 手动 Cookie」兜底入口。

### 已支持平台与发送通道（11 个）

| 平台 | 目标 `targets` 别名 | 发送通道 | 兜底登录 |
| :--- | :--- | :--- | :--- |
| 哔哩哔哩 | `bilibili`, `bili` | 纯 HTTP（0 隐藏浏览器） | —（复用原插件） |
| Twitch | `twitch` | 纯 HTTP Helix（0 隐藏浏览器） | —（复用原插件） |
| YouTube | `youtube` | 纯 HTTP InnerTube（`SAPISIDHASH`） | 自动补齐网页登录 / Cookie |
| 快手 | `ks`, `kuaishou` | HTTP 优先，触发风控时回退懒加载 WebView | —（复用原插件） |
| 抖音 | `douyin` | 按需懒加载隐藏 WebView | —（复用原插件） |
| 虎牙 | `huya` | 按需懒加载隐藏 WebView | 自动补齐网页登录 / Cookie |
| 斗鱼 | `douyu` | 按需懒加载隐藏 WebView | —（复用原插件） |
| 小红书 | `xiaohongshu`, `xhs` | 按需懒加载隐藏 WebView | —（复用原插件） |
| 网易CC | `cc`, `netease_cc` | 按需懒加载隐藏 WebView | 自动补齐网页登录 / Cookie |
| YY直播 | `yy` | 按需懒加载隐藏 WebView | 自动补齐网页登录 / Cookie |
| 企鹅体育 | `qie` | 按需懒加载隐藏 WebView | 自动补齐网页登录 / Cookie |

> 懒加载隐藏 WebView 平时 **0 占用**，仅在首次发送弹幕时创建并自动静音暂停音视频；连续闲置 **90 秒** 自动销毁，**退房、切后台或退出登录**时会立即销毁。
