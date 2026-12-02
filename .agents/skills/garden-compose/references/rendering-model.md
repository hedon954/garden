# Rendering Model · 底层渲染机制与 SVG 绘艺规范

先确定**内容归属关系**，再建容器层级，最后加边框、颜色与字号。完整字段与图标目录随时查 `npx --no-install garden ui schema`，不要凭印象猜测。

## 核心布局机制

1. **严格静态属性校验**：静态布局不再静默丢弃未知属性——写了 `<stack direction="row">`、`bg="..."`、`space={2}` 等未知属性会直接报 `compose-invalid` 并给出替换提示。横排用 `<row>`，自适应多栏用 `<columns min={220}>`，固定列数用 `<grid cols={N}>`。
2. **`<row>` 默认行为**：默认 `wrap` + `stretch`、`8px` 间距；直接子节点 `<card>`/`<stack>`/`<title>`/`<text>` 平分可用宽（`flex: 1 1 0`），`<icon>` 固定内容宽。显式 `justify` 控制主轴、`align` 控制交叉轴。当 `justify="between"` 或 `around` 时，直接 `<title>`/`<text>` 退回内容宽（适合标题+右侧徽标）。
3. **`row > stack` vs `row > group`**：主题中 `row > stack` 带 `12px` 顶部内边距；图标窄栏右侧应使用 `<group gap={2}>`（`width: 100%; min-width: 0`，无顶部内边距），把标题和**所有**正文段落放进同一个 `<group>`，`<divider/>` 放在 `<row>` 之间。
4. **`<card>` 子节点保序与 `<title>` 样式**：前导 `<title>`/`<badge>` 会作为卡片头；若 `<svg>` 等主体块写在 `<title>` 之前，`<card>` 会严格按作者书写顺序渲染。`<title>` 支持 `size="sm|md|lg|xl"`、`align`、`tone`。`<note>` 省略 `id` 时会自动生成稳定锚点。
5. **正文排版继承**：普通 `<text>` 与 `<title>` 默认继承文章真实字体、字号与行高（`size="sm"` `0.875em`、`lg` `1.125em`、`xl` `1.25em`，`<title>` 默认字重 `600`）。不要为塞满画面而缩字；遇到挤窄时先量视口 → `.article-reading-column` → `.garden-ui-body` 各层宽度与 padding。
6. **箭头方向看实际屏幕绘制**：`<arrow dir="right"/>` 的底层 SVG 朝下，桌面旋转为右，窄屏 `<=800px` 随默认 `row` 纵排自动取消旋转朝下。因此不要对流程 `<row>` 硬加 `wrap="nowrap"`。

## 组件选型总表

| 读者任务 | Compose 结构 |
|---|---|
| 参考资料与要点 | `resources/resource` + `point` + `reference` |
| 关键指标 | `metric`（原文数值 + 单位 + 说明） |
| 时间线 / 对比 / 分步 / 时序 | `timeline/event`、`compare/item`、`steps/step`、`lanes/actor/message` |
| 图标窄栏多段说明 | `stack → row(wrap="nowrap") → icon + group` + `divider`（原生 `icon-list/entry` 仅在需要宿主原生交互时使用） |
| 关联网络 / 交互选项 / 附件 / 离散条图 | `relations/entity/edge`、`choices/choice-option`、`files/file`、`plot/datum` |
| 完整 Markdown 块 / 安全 HTML | `<markdown>` 与 `<html>` 内容岛（支持 GFM 列表、代码、表格、`<details>` 及安全内联样式） |
| **自定义 2D 矢量示意图** | 安全 `<svg viewBox="...">` 矢量岛（静态与 Play 均可用，Play 内支持 `{expr}` 响应式更新） |
| 参数交互与数据图表 | Play 模式：`{@body}` 状态 + 控件 + `chart`/`bar`/`line`/`area`/`pie`/`table` |
| 独立离线可执行工具 | Play `<sandbox>`（字面 `html`/`css`/`js`，隔离 iframe） |

## `<svg>` 矢量图绘制规范（模板见 `references/svg-patterns.md`）

1. **职责分工**：图题、副标题、长解释和多栏外卡留在 Compose；`<svg>` 只画 2D 几何图元与精炼短标注。
2. **`viewBox` 与字号**：整宽图用 `viewBox="0 0 660 H"`（三栏小图 `0 0 220 H`），主标注 `12–15`、次标注 `>= 11`，四周留白 `>= 18`。
3. **双主题色板**：主线/主字用 `var(--ink, #1c1b18)`，挖空/光晕用 `var(--paper, #faf9f5)`，中性面用 `color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))`，强调面用 `color-mix(in srgb, <accent> 14%, var(--paper, #faf9f5))`。绝不在固定浅色底上叠 `var(--ink)`。
4. **箭头与 `#id` 隔离**：使用 `orient="auto"` 的 `<marker>` 并按连线色分建 marker；引擎自动为局部 `#id` 加唯一前缀，支持 `<mask>`、`<symbol>`、`<textPath>`、`<clipPath>` 与渐变。禁止 `<script>`、`<foreignObject>`、`<image>`、`<style>`、动画与外链 URL。
5. **避让与居中**：框/圆内文字用 `text-anchor="middle" dominant-baseline="central"`；弧线标注放凸侧外缘并留 `>= 14` 净距；压在轴线上的圆点加 `stroke="var(--paper, #faf9f5)" stroke-width="2.5"` 光晕。
6. **双主题目检**：完成后在浏览器中同时检查亮色与 `data-theme="dark"`，确认无穿字、无裁切、无暗底隐字。
