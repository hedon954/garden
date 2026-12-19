---
name: gpt-picture-to-garden
description: "把 ChatGPT 截图、交互卡片或信息图转成可验证的 Garden Compose（静态原语 / Play+SVG / 多行 <sandbox preset=\"editorial\">）：保留原图事实与区域层次，主底色透出 Garden 纸面，按临时对照页完成浏览器上下比对验收。"
---
# GPT Picture → Garden Compose

将文章配图或用户提供的 ChatGPT 截图 / 交互面板编译为保真、可验证的 `garden compose`。使用前先遵守 [garden-compose](../garden-compose/SKILL.md) 的写回与校验流程；只改用户授权的文章或块，不自动提交、推送或发布。

## 一、适用范围

- 用户提供 ChatGPT 对话截图、交互卡片（AppBlock）或技术说明图，要求转成 / 复刻成 `garden compose`
- 用户点名整篇文章，要求将其中的生成配图替换为可维护的 Compose 组件
- 普通实拍照片、文章封面、表情包保留原图片，不强行组件化

## 二、5 条铁律

1. **先读图，再定角色**：完整提取图中所有文字、数值、颜色语义、分组边界、箭头方向与交互控件；对照正文前后段落确认这张图服务的论证角色。不编造图中不存在的数据或因果，也不删除必读说明。
2. **三层选型，不拿错工具硬凑**：
   - **第一层 · 静态 Compose + `<svg>`**：架构图、对比卡、目录树、清爽无竖线表格（默认 `<table variant="clean">`）、带色 `<icon color="...">`、2D 矢量示意图。
   - **第二层 · Play + 响应式 `<svg>`**：滑杆 / 单选驱动公式、曲线（支持 `yFormat="duration"` 与 `selected` 高亮）、底部带 `ticks` 刻度的滑杆、随状态移动的矢量图（如日落罗盘、滑动窗口）。
   - **第三层 · 一等交互画布 `<sandbox preset="editorial">`**：凡是包含**行内操作按钮（移出/恢复）、跨卡片曲线虚线箭头、下拉菜单动态过滤、左右双栏点击卡片实时刷新 JSON、三栏事件合并模拟器、循环播放动画**的 ChatGPT 交互面板，直接用多行 `<sandbox title="..." preset="editorial">`（`<template>` + `<style>` + `<script>` + `<fallback>`），**绝不拿 Play 表单积木硬拼丑陋的控件墙**。
3. **主底色透明、次级分区按相对色差贴边**：
   - **不复刻生成图的纯白 `#fff` 或彩色整图底板**：主画布保持透明，透出 Garden 页面自己的纸面底色 `--paper`（暗色下自动切到深纸面）。
   - **保留原图的功能分区与高亮层次**：若原图确有次级分区（如右侧请求预览 / Event List、中间记忆控制带、知识库被采用行），用 `color-mix(..., var(--paper))` 按与原图相同的相对明度差（常见 3%–5%）铺满到外框边缘，分区内的卡片/代码块回落到 `var(--paper)` 抬出层次。
   - **单层贴边外框**：给整张图提供唯一一层清晰外框（`<sandbox>` 配 `frame: none` + 内部 `.panel` 贴边外框），分隔线直抵外框，杜绝双层套框或悬空截断线。
4. **先测量，再画图（不眼估、不瞎编图标）**：
   - 比例图、进度条、对话气泡与表格先采样原图的分段比例、与白底的明度差（例如对话气泡仅比底色深约 3 级，不要默认 14% 混色）以及字号档位。
   - 拆开三个独立距离：**卡片边缘留白**、**相邻元素缝隙**、**垂直中线对齐**；若原图本身存在错位或不利阅读的折返，按更易读的方式对齐（或先向作者确认）。
   - 小图标先裁出原图核对形状，优先映射现有 Lucide 图标名（如 `circle-user`、`bot`、`smartphone`、`folder`、`file-text`），不手造失真图形。
5. **原图保留、必读可见、暗色与窄屏一并达标**：替换正文图片引用时不删除 `content/assets/` 或 `*.assets/` 下的源图；必读信息不藏进折叠 `<note>`；`<sandbox>` 务必写清 `<fallback>` 摘要以供搜索索引和第三方分发。

## 三、选型速查表

| 参考图形态 | 唯一推荐路线 | 关键要点 |
|---|---|---|
| 并列要点 + 彩色图标 / 目录树 | Static `<stack>` + `<row wrap="nowrap">` + `<icon color="...">` | `<row>` 短文本不再挤压，`<icon>` 可直接上色且不再强居中 |
| 清爽无竖线表格 / 矩阵 / 周表 | Static `<table variant="clean">`（需格线写 `variant="grid"`） | 默认无竖线、行间极细分隔线；无需退回 `<html>` 岛 |
| 多图并排画廊（如表径实拍对照） | Static `<grid cols={3}>` + `<markdown>` 图片 | `<grid>` 内自动紧凑圆角展示 |
| 分段色条 / 架构流 / 2D 几何 | Static `<svg viewBox="...">` | 先量原图比例与色值；用 `var(--ink)`/`var(--paper)`/`color-mix()` |
| 单变量公式 / 曲线 / 滑杆联动图 | Play + `<slider ticks={[...]}>` + `<chart selected={...} yFormat="duration">` / 响应式 `<svg>` | `Choice`/`Stat` 可省略 `label`；颜色属性支持表达式 |
| 高密度多区交互卡（ChatGPT AppBlock） | 多行 `<sandbox title="..." preset="editorial">` + `frame: none` | 详见 [sandbox-editorial.md](../garden-compose/references/sandbox-editorial.md)；必须带 `<fallback>` |

## 四、复刻与上下对照闭环工作流

1. **拆解原图**：列出目标图路径、所在章节与上下文角色；逐张记录可见文字清单、颜色语义、区域划分、交互状态及需要修正的不合理处。
2. **搭建临时对照页（复杂图或精确复刻必填）**：在本地开发预览（`make dev`）中放一张临时对照（上方 `![原图](...)`，下方 `garden compose` 复刻块），确保两者处于**完全相同的阅读栏宽**。
3. **写回与静态校验**：
   ```sh
   node .agents/skills/garden-compose/scripts/scan.mjs content/posts/post.md
   node .agents/skills/garden-compose/scripts/apply.mjs content/posts/post.md --id ID --base HASH --file /tmp/replacement.md
   node .agents/skills/garden-compose/scripts/check.mjs content/posts/post.md
   npx --no-install garden verify content/posts/post.md
   ```
4. **真机浏览器验收（不跳过）**：
   - 若原图是宽屏：先在桌面阅读列（~740px）逐项比对原图与复刻（外框、分区色差、列宽、对齐、图标、字号、交互状态切换），直到一致；再切 **375px 窄屏** 确认无横向溢出（`scrollWidth <= clientWidth`）、无遮挡错乱。
   - 若原图是窄屏：先在 375px 复刻一致，再切桌面阅读列确认排布舒展无异常。
   - 切 **浅色 / 深色双主题**，确认文字对比度、分区底色与语义标签均清晰可读。
5. **落盘正式文章并清理临时对照**：将验收通过的 `garden compose` 围栏写回目标博文对应位置，移除临时对照页，再跑一次 `make check diff` 或 `garden verify`。

## 五、交付汇报

汇报须清晰分开三项，缺少对应证据就明写**未验证**：
- 复刻了哪些图、分别选用哪一层路线（Static / Play / Sandbox）及做了哪些叙述/对齐优化；
- 结构与静态校验结果（`check` / `verify`）；
- 浏览器几何与交互验收结果（740px 桌面、375px 窄屏、亮/暗双色、实际点击过的交互状态）。
