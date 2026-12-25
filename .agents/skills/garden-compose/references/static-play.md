# Static vs Play · 一套入口的静态与交互边界

作者始终写 `garden compose`，内部按读者任务决定用静态声明还是 Play 交互（带 `---` 头部与 `{@body}`）。小写标签是唯一作者语法；内部编译 IR 不是作者接口。

## 静态模式 vs Play 模式核心差异（防混用速查）

| 维度 | 静态模式（Static） | 交互模式（Play） |
|---|---|---|
| 外框开关 | 外层 `<figure frame="none">…</figure>` | 头部写 `frame: none` + `---` |
| 多栏布局 | `<grid cols={N}>` 或 `<columns min={220}>` | `<columns>`（Play 中**没有** `<grid>`） |
| 段落文字 | `<text>` / `<title size="lg">` | `<p>` / `<h4>` / `<stat>` / `<meter>` |
| 自定义 `<svg>` | 静态安全 `<svg viewBox="...">` | **支持响应式 `<svg>`**：属性、路径 `d="M {x} ..."` 与文本均可插值 `{expr}` |
| 内容岛 | `<markdown>` / `<html>`（静态正文/列表） | `<markdown>` / `<html>`（字面内容，不插值） |
| 校验行为 | 未知静态标签或属性直接报 `compose-invalid` | 校验 props/子项/受限表达式，报 `ui-prop`/`ui-expr` |

## 能力边界一览

| 任务 | 能力与边界 |
|---|---|
| 静态结构与排版 | `stack`/`row`/`group`/`grid`/`columns`/`card`/`box`/`band`/`divider`/`separator` 等；未知属性直接报错并给出替换提示。 |
| 文章内容岛 | `<markdown>` / `<html>` 岛共享文章 Markdown/GFM 与安全 HTML/CSS；`<text>`/`<title>`/`<caption>` 为行内上下文。 |
| 2D 矢量示意图 | 安全 `<svg viewBox="...">` 矢量岛（静态与 Play 均可用）；自动隔离局部 `#id`，支持 `var(--ink)` / `var(--paper)` / `color-mix(...)`；拒绝 `<script>`、`<foreignObject>`、`<image>`、`<style>`、动画与外链。模板见 `references/svg-patterns.md`。 |
| 语义场景 | `resources`/`metric`/`timeline`/`compare`/`icon-list`/`files`/`relations`/`choices`/`plot`。确切字段与允许子项以 `npx --no-install garden ui schema` 为准。 |
| Play 参数交互 | 头部 `---`，可选 `caption:`；`{@body const [n, setN] = DIL.useState(3)}`、派生常量、`{expr}`（支持 `.map`/`.filter`/`.slice`/`.toFixed` 等纯方法）、`{#if}...{:else if}...{:else}...{/if}`、`{#each}`、控件（`slider` 含 `ticks`、`choice` 与 `stat` 可省 `label`、`toggle`/`button`/`stepper`）、动态颜色表达式与图表（`chart` 含 `selected` 与 `duration` 格式/`pie`/`table`）。图本身已经说清楚时不要补一句 caption。 |
| 一等交互画布 `<sandbox>` | 同一 Compose 入口内的多行 `<sandbox title="..." preset="editorial">`（`<template>`/`<style>`/`<script>`/`<fallback>`，亦兼容旧单行属性）；离线隔离 iframe + 视口懒加载 + 自动文本摘要。详见 `references/sandbox-editorial.md`。 |

## 易错规则

- **Play 变量命名**：受限表达式内置函数包括 `sum`、`min`、`max`、`avg`、`len`、`round`、`floor`、`ceil`、`abs`、`clamp`、`range`、`fmt` 等，状态或派生变量**不要与内置函数重名**（例如用 `winSum` 替代 `sum`）。
- **内容岛与表达式边界**：`<markdown>` / `<html>` 岛始终是字面内容，不做 Play 表达式插值；需要随状态变化的值写在 Play 组件或 Play `<svg>` 内。
- **字号与外框**：正文默认继承文章动态字体与行高；`frame="none"` / `frame: none` 只去掉最外层场景壳，不影响内部卡片边框与底色。
- **验证真实产物**：不要凭「标签同名」推断静态与 Play 互换；用到交互时需在完整主题下检查默认态与状态切换后的渲染结果。
