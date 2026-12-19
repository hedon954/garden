<div align="center">

<img src="public/favicon.svg" alt="Garden" width="52" height="52" />

# Garden

**面向深度长文与 AI 协作的开源个人博客引擎**

用纯 Markdown 沉浸式写作，用一句自然语言驱动交互式智能 UI，通过 GitHub Pages 零运维静态发布。

[![npm version](https://img.shields.io/npm/v/hd-garden?style=flat-square&color=1f7a5c)](https://www.npmjs.com/package/hd-garden)
[![node](https://img.shields.io/badge/node-%3E%3D22.13.0-1b1a18?style=flat-square)](https://nodejs.org/)
[![license](https://img.shields.io/github/license/hedon954/garden?style=flat-square&color=5b42a6)](LICENSE)
[![handbook](https://img.shields.io/badge/handbook-hedon.top%2Fgarden-c85a32?style=flat-square)](https://hedon.top/garden/)

[**在线用户手册**](https://hedon.top/garden/) · [**线上博客演示**](https://hedon.top/) · [**智能 UI 示范合集**](https://hedon.top/garden/components/showcase-openai-iui/) · [**更新日志**](CHANGELOG.md) · [**English**](README.en.md)

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme-hero-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/readme-hero-light.png" />
  <img src="docs/assets/readme-hero-light.png" alt="Garden 纸墨阅读界面与交互式智能 UI（自动适配亮暗模式）" width="100%" />
</picture>

</div>

---

## 为什么选择 Garden

大多数静态博客让你二选一：要么只能写干巴巴的 Markdown 和死板的配图，要么得在博客仓库里堆满前端样板代码、组件依赖和样式补丁。

Garden 把博客彻底拆成干净的两层——**你的仓库只保存 `content/` 稿件与一份 `site.config.yaml`**，其余一切由 `hd-garden` 引擎接管：

| 特性 | 说明 |
| --- | --- |
| **Claude 纸墨阅读质感** | 740px 黄金阅读列、宽图（1040px）与宽表（1340px）自适应外扩、中英文标点防孤立、顶部阅读进度与目录联动，亮暗双色原生适配。 |
| **唯一组件入口 `garden compose`** | 在同一围栏内平滑覆盖 **静态说明图 → Play 参数图表与响应式 SVG → 多行 `<sandbox preset="editorial">` 离线交互画布**，无需背标签或维护前端工程。 |
| **AI Native 写作闭环** | 随站分发 `AGENTS.md`、三大受管技能（`garden-compose` / `gpt-picture-to-garden` / `garden-post-review`）与 `pre-commit` 守门钩子，Cursor / Claude Code / Codex 开箱即用。 |
| **所见即所得编辑器插件** | 随包附带 **VS Code / Cursor** 与 **Typora** 插件：`/garden` 21 种图示可视化插入、与真实博客共用同一套 `<GardenBlock>` 渲染内核，Typora 原位纯预览对标 Mermaid。 |
| **零后端静态工程力** | 构建期自动预测量本地/远程图片宽高防抖动、本地化 `{card}` 链接卡片与 `{source}` 来源胶囊、内联透明底可选中文字的 `.excalidraw` SVG，并产出 IndexedDB + Fuse.js 双层离线全文搜索。 |
| **隐私友好的双仓部署** | 草稿与写作源仓库可保持私有，推送即自动将纯静态产物发布到公开 GitHub Pages 仓库，线上零数据库、零服务器维护成本。 |

---

## 30 秒上手

需要 **Node.js `>= 22.13.0`**、**Git** 与 **GNU Make**：

```bash
npx hd-garden init my-blog
cd my-blog
npm install
make dev
```

首次运行 `make dev` 会自动完成环境初始化、安装 `.agents/skills/` 三大托管技能、写入 `pre-commit` 检查钩子，并启动本地预览（默认包含草稿，访问 `http://localhost:3000`）。

> 公开 npm 包名是 `hd-garden`；初始化进入站点目录后即可通过 `npx garden` 或 `make` 命令调用。

---

## 智能 UI：从一句自然语言到交互画布

遇到纯文字说不清的架构关系、参数权衡或复杂交互面板时，在文章里写一个 `garden compose` 围栏描述你的想法即可：

````markdown
```garden compose
做一个 5K 跑步成绩折线图：展示最近 8 次用时（从 28:10 提升到 25:40），
下方用 1–8 胶囊按钮切换选中任意一次，折线图双圈高亮当前点并显示对比首次快了多久。
```
````

对 AI Agent 说一句「编译这篇」，Agent 会按站点内的 `garden-compose` 技能定位哈希、按需查阅权威组件目录并**只替换这一个围栏**（原文零篡改）。文章里有 ChatGPT 截图或交互卡片时，也可直接交给内置 `gpt-picture-to-garden` 技能一键转写。

### Play 原生交互图表与响应式 SVG

支持 `{@body}` 状态推导、安全纯数组/字符串方法、`<slider ticks>`、`<chart yFormat="duration" selected>` 双圈高亮与三角函数联动 `<svg>`，静态构建期同时产出可读快照与搜索文本：

<p align="center">
  <img src="docs/assets/readme-compose-play.png" alt="Garden Compose Play 原生 duration 折线图与双圈点选" width="100%" />
</p>

### 一等离线交互画布（`<sandbox preset="editorial">`）

需要多区联动面板、可编辑条件卡、动态测量连线或事件流模拟器时，在同一 `garden compose` 围栏内直接写多行 `<sandbox preset="editorial">`（`<template>` / `<style>` / `<script>` / `<fallback>`）——主画布透出 Garden 纸面、次级功能区保留微妙色阶对比、支持亮暗同步、375px 手机端自动堆叠与视口懒加载：

<p align="center">
  <img src="docs/assets/readme-sandbox-editorial.png" alt="Garden Compose 多行 sandbox editorial 交互画布" width="100%" />
</p>

> 更多真实可交互范例：[**OpenAI Intelligent UI 全部 14 组示例**](https://hedon.top/garden/components/showcase-openai-iui/) · [**上下文工程 11 组交互实例**](https://hedon.top/garden/components/showcase-context-engineering/) · [**21 种常用图示全览**](https://hedon.top/garden/components/diagrams/)

---

## 编辑器插件与 AI 协作套件

### 编辑器原位预览（随 `hd-garden` 一并发行）

```bash
npx garden editors install --yes       # 同时安装 VS Code / Cursor 与 Typora 插件
npx garden editors install --vscode    # 仅安装 VS Code / Cursor
npx garden editors install --typora    # 仅安装 Typora（需先装 typora-community-plugin）
```

- **VS Code / Cursor**：`Cmd/Ctrl+Alt+I` 插入 21 种图示草稿、块顶 CodeLens 状态栏、Problems 实时波浪线诊断、Markdown 侧栏真实交互预览与原生围栏一键折叠。
- **Typora**：输入 `/garden` 弹出带缩略图的 21 种图示选择器；围栏默认只展示渲染预览（与 Mermaid 一致），点击图示任意非交互区或右上角 **「源码 / 收起源码」** 按钮即可在上方展开编辑，点击外部正文自动收起。

### 三大受管 AI 技能（`.agents/skills/`）

| 技能 | 职责 |
| --- | --- |
| **`garden-compose`** | 将自然语言想法编译为可验证的静态 / Play / `<sandbox>` 组件，或按错误码修复排版与语法问题。 |
| **`gpt-picture-to-garden`** | 将博文中的 ChatGPT 截图、交互卡片（AppBlock）或信息图高保真转写为纸面融合的 Garden Compose。 |
| **`garden-post-review`** | 交付前单篇体检：修复确定性结构错误、校验全部组件，并对散文措辞只提建议不擅自改写。 |

---

## 日常写作工作流

```bash
make new TITLE="慢慢写" SLUG=writing-pace   # 创建文章草稿（自动配齐 Front Matter）
make dev                                   # 同步索引、拉取增量外链元数据并本地预览（含草稿）
CONTENT_INCLUDE_DRAFTS=0 make dev          # 仅预览已公开文章
make cover IMAGE=raw.png POST=post.md      # 一键压缩 <300KB 封面并写回 Front Matter
make check diff                            # 只对 Git 改动文稿做快速结构与组件预检
make check                                 # 全站严格校验 + 生产构建
make update MESSAGE="发布新文章"            # 校验通过后提交并推送触发自动发布
make engine                                # 从官方 npm 升级 hd-garden 并同步托管技能
```

---

## 文档导览

完整中文用户手册部署在 **[https://hedon.top/garden/](https://hedon.top/garden/)**，也可以直接浏览仓库源文件：

| 章节 | 线上地址 | 仓库源文件 |
| --- | --- | --- |
| **快速上手与双仓部署** | [使用指南](https://hedon.top/garden/guide/quick-start/) | [`docs/handbook/guide/quick-start.md`](docs/handbook/guide/quick-start.md) |
| **AI 协作实战（9 组样例）** | [AI 协作](https://hedon.top/garden/guide/ai-collaboration/) | [`docs/handbook/guide/ai-collaboration.md`](docs/handbook/guide/ai-collaboration.md) |
| **内置组件与智能 UI** | [智能 UI](https://hedon.top/garden/components/intelligent-ui/) | [`docs/handbook/components/intelligent-ui.md`](docs/handbook/components/intelligent-ui.md) |
| **框架设计与底层原理** | [底层原理](https://hedon.top/garden/design/internals/) | [`docs/handbook/design/internals.md`](docs/handbook/design/internals.md) |
| **CLI、Makefile 与 AI 套件** | [skills / AGENTS.md](https://hedon.top/garden/scripts/ai-kit/) | [`docs/handbook/scripts/ai-kit.md`](docs/handbook/scripts/ai-kit.md) |
| **Typora / VS Code 插件** | [扩展插件](https://hedon.top/garden/extensions/) | [`docs/handbook/extensions/index.md`](docs/handbook/extensions/index.md) |
| **可选独立管理后台** | [管理后台](https://hedon.top/garden/guide/admin/) | [`docs/admin-service.md`](docs/admin-service.md) |

---

## 许可证

[MIT](LICENSE) © [Hedon](https://github.com/hedon954)。欢迎使用 Garden 搭建你的数字自留地，使用本框架构建的公开站点请保留页脚中的 Garden 署名链接。
