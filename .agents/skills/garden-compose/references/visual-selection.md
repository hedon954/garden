# Visual Selection · 按内容关系选型

需要决定怎么画图时阅读；局部微调不必重复通读。

## 选型三步

1. **先分事实与效果**：普通Markdown优先，普通列表或表格说得清就不强行包组件。尊重明确效果，但绝不编造事实——没有顺序不画流程，没有因果不加因果箭头，没有数据不造图表。
2. **先看移动端阅读任务**：结合 `references/mobile-contract.md` 判断扫读/顺序/对照/空间关系，默认正文基线、左对齐、自然换行，外层编辑性插图默认 `<figure frame="none">`。
3. **取一条唯一推荐路线**：下表给出默认首选，但**不是组件白名单**；没有现成配方时按 `references/composition-patterns.md` 自由组合。

| 效果 / 读者问题 | 唯一推荐路线 | 不这样用 |
|---|---|---|
| 图标窄栏、标题正文共左缘 | `icon-rail`：`stack` 重复 `row(icon + group)`，`divider` 在 `row` 间 | 不把正文放 `row` 外；不当流程 |
| 短阶段从左到右 | `flow-row`：默认 `wrap` 的 `row` + `arrow dir="right"`（窄屏自动纵排） | 不加 `nowrap` 硬撑手机 |
| 长阶段或纵向顺序 | `flow-stack`：`stack` + `arrow dir="down"` | 无顺序条目不加箭头 |
| 原文关键数值 + 标签/单位 | `metric`：保留原始数值、单位与说明 | 不造数据；纯文字仍用 `equal-cards` |
| 并列等宽卡片 | `equal-cards`：`grid cols={N}`（或 `columns min={220}`）+ 直接 `card` | 无共同对比维度不用 `compare` |
| 图标贴标题，两者一起居中 | `centered-chip`：内容宽标题壳 + 图标标题行，正文另起左对齐行 | 不把整份长清单全部居中；候选须浏览器验收 |
| 跟正文一样的列表 | `prose-list`：普通 Markdown；场景内用 `<markdown>` 岛 | 不用 `•` 拼假列表 |
| 去外框 / 留内框 | 原路线 + 外层 `<figure frame="none">`（Play 用 `frame: none`） | 不把透明底色当去边框 |
| 2D 几何 / 空间示意（滑动窗口、内存指针、环形缓冲、弧线状态机、纵轴分支轨） | `vector-schematic`：Compose 承载体例与标题 + 安全 `<svg viewBox="0 0 660 H">` 岛（骨架见 `references/svg-patterns.md`） | 不用 HTML 叠盒硬拼弧线/指针；不把长正文塞进 `<svg>` |

## 典型内容关系 → 组件映射

| 读者问题 | 推荐组合 | 边界 |
|---|---|---|
| 并列类别 | `grid` + 等宽 `card`（1–6 列） | 不加箭头或虚构排序 |
| 图标窄栏多段说明 | `stack` + `row(icon + group)` + `divider`（详见 `layout-recipes.md`） | 非流程；标题与所有段落共用右栏 |
| 简单条目 | 普通 Markdown 列表；场景内用 `list`/`list-item` 或 `<markdown>` 岛 | 普通 Markdown 等价时直接保留 |
| 顺序链 | `stack` + `arrow dir="down"`；短链可用 `row` + `arrow dir="right"` | 仅表达原文明确顺序 |
| 分步解释 | `steps` + `step`（1–8 步），可选 `note` 展开细节 | 非时间比例轴 |
| 时间节点 | `stack` + `row(badge/caption + text)` 或 `timeline/event` | 保留原日期与顺序，不隐含等距刻度 |
| 包含或分层 | 嵌套 `card`/`box`/`band` | 包含不等于数据流，不乱加箭头 |
| 一分多 | 上级 `card` → `fan n="2..4"` → 下级 `row`/`grid` | 示意分叉，非任意图路由 |
| 多项汇总 | 上级 `row`/`grid` → `join` → 结果 `card` | 原文确实汇合才用 |
| 对照 | `compare` + `item`（2–4 项）；多字段用表格或等宽卡 | 必须有真实共同维度，不虚构胜负 |
| 交互时序 | `lanes` + `actor` + `message from="1" to="2"`（2–4 角色，1–8 消息） | 非通用 UML 引擎 |
| 重点注释 | `callout`（`note`/`tip`/`warn`）、`badge`、`kpi`、`note` | 关键数值必须来自原文 |
| 表格 | 优先 Markdown 表格；场景内用静态 `<table variant="clean">`（默认无竖线细横线，需格线写 `variant="grid"`） | 静态单元格，无排序筛选 |
| 分组切换 | 静态 `tabs` + `tab title="…"` | 会隐藏其他面板，不隐藏必须同时对比的事实 |
| 参数实验 | Play `{@body}` 状态 + `slider`（支持 `ticks`）/`choice`（`label` 可选）/`toggle`/`button` + `stat`/`meter` 或响应式 `<svg>` | 纯函数与常用数组/字符串纯方法白名单；不编造模型 |
| 数据图 | Play `chart`（支持 `selected` 选中高亮与 `duration` 格式）+ `bar`/`line`/`area`；占比用 `pie` + `slice` | 数值必须来自原文或真实公式 |
| 2D 几何示意图 | Compose 外层 + 安全 `<svg viewBox="...">` 矢量岛（Play 内支持 `{expr}` 联动；显式 `width` 可作行内小图标） | 需正数 `viewBox` 与亮暗双主题适配（`references/svg-patterns.md`） |
| 高密度交互面板 / 动效 | 多行 `<sandbox title="..." preset="editorial">`（`<template>`/`<style>`/`<script>`/`<fallback>`） | 完全离线隔离；自带透明纸面单外框与相对色差分区（`references/sandbox-editorial.md`） |

## 能力边界

No arbitrary SVG/canvas（禁用 `<script>`、`<foreignObject>`、`<image>`、`<style>`、动画、外链与裸 `<canvas>`；2D 示意图统一走安全白名单 `<svg viewBox="...">` 矢量岛，独立交互小工具走 `<sandbox>`）。不承诺自定义外部 CSS/JS、自动图布局避障或静态与 Play 完整标签等价。遇到确实超出现有语法的硬约束，如实说明缺口并给出保真替代方案，不静默降级或编造标签。
