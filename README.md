# 狙盘手·短线交易技术文档（静态单页）

一个**零依赖、可离线**的静态单页站点：一个 `index.html` + 一个本地 Vue 运行时，共约 300 KB。
直接丢进 GitHub Pages 仓库根目录即可访问，不需要任何构建步骤。

## 文件说明

| 文件 | 作用 |
|---|---|
| `index.html` | 全部内容（HTML + CSS + JS 内联），约 140 KB |
| `vue.global.prod.js` | Vue 3 生产版运行时（本地化，替代原站的 unpkg CDN） |
| `search-index.js` | 全文检索数据，由 `tools/build-search-index.mjs` 从页面本体抽取生成 |
| `tools/build-search-index.mjs` | 索引生成脚本（开发用，需要 jsdom） |
| `.nojekyll` | 告诉 GitHub Pages 跳过 Jekyll 处理，避免以 `_` 开头的文件被忽略 |
| `README.md` | 本文件 |

## 相对原站的改动

内容与视觉与原站一致，仅做了工程加固：

1. **Vue 本地化**：原站从 `unpkg.com` 加载 Vue，国内网络经常超时，而全部内容都由 Vue 渲染——CDN 一挂就是白屏。现在改为同目录加载，可断网使用。
2. **哈希路由**：`#/chapter1` … `#/chapter7` 可直接分享、刷新不丢页、浏览器前进/后退可用；标签页标题随章节变化。
3. **搜索增强**：全文索引覆盖全部 54 个章节段落（含 v-for 渲染出的卡片），命中词高亮、显示上下文片段；查询写入 `#/search?q=...`，刷新后结果还在；索引未加载时自动回退到内置要点条目。
4. **补全元信息**：`description`、Open Graph、favicon（内联 SVG）、`theme-color`。
5. **打印样式**：`Ctrl+P` 输出白底黑字，隐藏侧边栏和顶栏，卡片不跨页断裂。
6. **回到顶部**按钮（滚动 600px 后出现）。
7. **页脚**：补上来源说明与投资风险免责声明。

## 部署到 GitHub Pages

### 方式一：用户主页仓库（推荐，地址最短）

```bash
# 在 github.com 新建一个 public 仓库，名为 <你的用户名>.github.io
cd dragon-site
git init -b main
git add -A
git commit -m "feat: add 狙盘手 短线交易技术文档"
git remote add origin https://github.com/<用户名>/<用户名>.github.io.git
git push -u origin main
```

推送后进入仓库 **Settings → Pages → Source: Deploy from a branch → main / (root) → Save**。
1–2 分钟后访问 `https://<用户名>.github.io/`。

### 方式二：普通项目仓库

仓库名随意（如 `dragon-notes`），同样推送后在 Settings → Pages 里启用，访问地址为
`https://<用户名>.github.io/dragon-notes/`。

## 本地预览

双击 `index.html` 即可（已支持 `file://` 协议，无需服务器）。若想用本地服务器：

```bash
python -m http.server 8000
# 打开 http://localhost:8000/
```

## 更新内容

内容全部在 `index.html` 里：章节模板写在 `<main>` 中，卡片/规则数据写在 `<script>` 顶部的数组里
（`navGroups`、`chapters`、`ztSixStrategies`、`allContent` 等）。改完 `git commit && git push`，Pages 会自动重建。

### 改完内容记得重建搜索索引

搜索数据在 `search-index.js`，它是从 `index.html` 抽出来的，不会自动更新：

```bash
npm i -D jsdom          # 只在本地生成索引时需要
node tools/build-search-index.mjs
```

脚本会真实渲染每个章节（包括 tab 切换和 `v-for` 生成的卡片），输出 54 个段落块。
控制台会打印块数与体积；改了正文却忘了重建，搜索结果就会落后于页面。

## 版权与免责

- 内容整理自公开流传的「狙哥学习文件 / 狙盘手」资料，**版权归原作者所有**，本仓库仅作个人学习存档。
- 文中所有方法、点位与案例均为技术分析笔记，**不构成任何投资建议**；A 股短线交易风险极高，据此操作盈亏自负。
- 如原作者要求下架，请删除本仓库或设为私有。