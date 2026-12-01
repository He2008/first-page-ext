# 极简新标签页 · v0.0.1 技术文档

## 1. 技术选型与架构约束

* **扩展规范**：Chromium Manifest V3（适配 Microsoft Edge）。
* **技术栈**：原生 HTML5 + CSS3 + ES6+ JavaScript，零第三方库、零构建工具。
* **运行模式**：100% 本地静态资源打包，完全离线可用，不发起任何网络请求，不申请任何敏感权限（`permissions` 留空）。
* **核心指标**：按下 `⌘T` 后首帧即渲染背景与时间，无白屏闪烁，地址栏保持默认输入焦点。

---

## 2. 目录结构

建议存放在本地固定路径（如 `~/ssd/code/first-page-ext/`），避免因目录移动导致 Edge 扩展失效：

```text
first-page-ext/
├── manifest.json       # MV3 扩展清单，声明新标签页覆盖
├── newtab.html         # 页面结构与内联样式
├── newtab.js           # 时钟渲染、定时器对齐、快捷链接渲染
└── assets/
    └── bg.webp         # 可选：本地打包背景图（建议 ≤ 300KB）

```

---

## 3. 核心配置设计 (`manifest.json`)

通过 `chrome_url_overrides.newtab` 接管 Edge 普通窗口的新标签页，不声明任何多余权限与后台脚本（无 Service Worker，降低内存占用）：

```json
{
  "manifest_version": 3,
  "name": "first-page-ext",
  "version": "0.0.1",
  "description": "极简离线新标签页",
  "chrome_url_overrides": {
    "newtab": "newtab.html"
  }
}

```

---

## 4. 模块设计

### 4.1 渲染与样式 (`newtab.html`)

* **样式内联**：MV3 允许内联 `<style>`，将全部 CSS 写入 `<head>`，省去独立样式表加载开销。
* **防白屏与配色兜底**：
* 在 `<head>` 中声明 `<meta name="color-scheme" content="dark">`（若默认浅色则改为 `light`），避免深色背景下新建标签页瞬间闪白。
* `html, body` 设置与背景图主色调一致的纯色 `background-color` 作为底色；启用背景图时通过 `background-image: url('./assets/bg.webp')` 配合 `background-size: cover; background-position: center;` 铺满。


* **排版与防抖动**：
* 使用系统默认无衬线字体栈（`-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`），零字体加载延迟。
* 时钟元素启用 `font-variant-numeric: tabular-nums;`，确保分钟数字变化时宽度固定、不产生水平偏移。


* **脚本加载时机**：MV3 默认 CSP 禁止内联 `<script>`，将 `<script src="newtab.js"></script>` 紧跟在时钟和快捷链接 DOM 容器之后引入，同步执行，确保首帧渲染完成前即写入时间，避免出现先空白后跳字。

### 4.2 时钟模块 (`newtab.js`)

| 需求点 | 实现方案 |
| --- | --- |
| **时间格式** | 使用 `Date` 获取本地时间，格式化为 24 小时制 `HH:MM`（补零）。 |
| **整分对齐** | 首次渲染后计算距离下一分钟的剩余毫秒数 `60000 - (Date.now() % 60000)`，通过 `setTimeout` 对齐整分节点后再循环调度，避免每秒轮询。 |
| **休眠唤醒校准** | 监听 `document.addEventListener('visibilitychange', ...)`，当页面从后台切回可见状态（或设备休眠唤醒）时，立即重新渲染时间并重置下一个整分定时器。 |

### 4.3 快捷链接模块（可选）

* **配置方式**：在 `newtab.js` 顶部维护一个静态数组 `LINKS = [{ title: 'GitHub', url: '[https://github.com](https://github.com)' }, ...]`，数组为空时不渲染容器。
* **离线与性能约束**：不请求第三方 Favicon API，仅使用纯文字胶囊或简单字符样式，确保零外部请求。
* **打开方式**：默认在当前标签页跳转（标准 `<a>` 标签，不加 `target="_blank"`）。

### 4.4 焦点控制

* 页面内不放置 `<input>`，不使用 `autofocus` 属性，不在 JS 中调用任何 `.focus()` 方法。
* 依赖 Edge 原生行为：使用 `chrome_url_overrides.newtab` 时，新建标签页默认将光标停留在地址栏。

---

## 5. 性能与资源规范

* **背景图规格**：
* 格式优先选用 **WebP** 或 **AVIF**。
* 分辨率控制在常用显示器分辨率（如 `1920×1080` 或 `2560×1440`），文件体积压缩至 **200~300KB 以内**，减少本地解码耗时。


* **页面体量**：HTML + CSS + JS 总代码体积控制在 **5KB 以内**。

---

## 6. 安装与验收方案

### 6.1 本地安装步骤

1. 在 Edge 地址栏打开 `edge://extensions/`。
2. 开启左侧或右上角的 **开发人员模式**。
3. 点击 **加载解压缩的扩展**，选择 `first-page-ext/` 目录。
4. 按 `⌘T` 打开新标签页，在 Edge 首次弹出的「是否保留更改」提示中选择 **保留更改**。

### 6.2 验收对照清单

在同一 Edge 配置文件下，分别单独启用 **Momentum** 与 **自制扩展** 进行对比测试：

| 验收项 | 操作方式 | 验收标准 |
| --- | --- | --- |
| **首次打开速度** | 重启 Edge 后首次按 `⌘T` | 背景与时钟无明显延迟，无白屏闪烁。 |
| **连续打开体验** | 快速连续按 5~10 次 `⌘T` | 每个标签页瞬间成型，无卡顿或资源加载转圈。 |
| **地址栏焦点** | 按 `⌘T` 后直接敲击键盘输入网址并回车 | 字符直接进入地址栏，无需鼠标点击。 |
| **离线可用性** | 断开网络后按 `⌘T` | 背景、时钟、快捷链接全部正常显示，控制台无报错。 |
| **时间准确性** | 观察整分钟切换，以及切出标签页数分钟后再切回 | 时间与系统时钟同步，切回时立即校准。 |