---
name: garden-compose
description: "将原文与一句效果或参考图，编译为 Garden Compose 内保真、可验证的说明布局；用于创作、微调及修复。"
---
# Garden Compose

只处理用户授权的文章/块；建议请求不写文件。不自动提交、推送、发布、安装依赖或在文章任务中修改技能。

## 一、5 条铁律

1. **原文保真**：保留作者措辞、顺序、完整段落和资源，不补摘要、数据、因果。普通 Markdown 足够就不加组件。
2. **单一围栏入口**：作者只写 `garden compose` 围栏；不要求作者填技术表单或写冗长提示词。
3. **默认承担移动端责任**：所有新布局先从最窄屏推导可持续结构（`references/mobile-contract.md`），不缩字凑版、不删字、不用硬 `nowrap` 挤爆手机。
4. **唯一推荐默认，不是限定合法组件的白名单**：先选最贴合的路线；没有配方不是失败条件，按 `references/composition-patterns.md` 组合新形式。
5. **以真实 schema 与工具结果为准**：语义字段、图标、允许子项以 `npx --no-install garden ui schema` 为准（按需存 `.garden`，不预读整本目录）；未做浏览器检查就写未验证。

## 二、30 秒选型路由（按需只读对应 1 份 reference）

选型先读 `references/visual-selection.md` 与 `references/mobile-contract.md`，再按内容关系选唯一路线：

| 内容关系 / 需求 | 路线与结构 | 按需查阅 |
|---|---|---|
| 普通段落 / 列表 / 表格 | **保留普通 Markdown**（场景内列表用 `<markdown>` 岛） | — |
| 独立类别并列卡片 | `equal-cards`：`<grid cols={N}>` + `<card border="subtle" background="transparent">` | `references/layout-recipes.md` |
| 图标窄栏 + 多段正文 | `icon-rail`：`<stack>` 内重复 `<row wrap="nowrap"><icon/><group>…</group></row>` + `<divider/>` | `references/layout-recipes.md` |
| 原文关键数值 + 单位 | `metric`（不造数值；无数值类别仍用 `equal-cards`） | `references/layout-recipes.md` |
| 标题 + 右侧徽标 | `<row align="center" justify="between" wrap="nowrap"><title align="start">…</title><badge>…</badge></row>` | `references/layout-recipes.md` |
| 顺序 / 分支 / 对比 / 时序 / 面板 | `flow-row`/`flow-stack`/`steps`/`fan`/`join`/`compare`/`lanes`/`tabs` | `references/composition-patterns.md` |
| 2D 几何示意图（滑动窗口、内存指针、环形缓冲、弧线状态机、分支轨） | Compose 承载体例与标题 + 安全 `<svg viewBox="0 0 660 H">` 矢量岛 | `references/svg-patterns.md` |
| 可调参数 / 数据图 / 响应式 `<svg>` | Play 模式（`---` + `{@body}` + 控件 / 图表 / 动态 `<svg>`；`caption:` 可选） | `references/static-play.md` |
| 高密度多区交互面板 / 动效 / 自定义 DOM | 多行 `<sandbox title="..." preset="editorial">`（`<template>`/`<style>`/`<script>`/`<fallback>`） | `references/sandbox-editorial.md` |

陌生组合或参考图再读 `references/rendering-model.md`；需要把 ChatGPT 截图或交互卡片复刻为 Compose 时进入 `gpt-picture-to-garden` 技能。框与颜色分别按需读 `references/frames.md`、`references/colors.md`。`frame`、`tone`、`size` 是正交旋钮，微调时不换组件家族。

## 三、弱模型最容易踩的 8 个坑（❌ → ✅）

1. **❌ 写虚构静态属性**（`<stack direction="row">`、`bg="..."`、`space={2}`、`p={3}`）→ **✅ 静态未知属性会直接报错**；横排用 `<row>`，底色用 `background`/`backgroundColor`，间距用 `gap`，内边距用 `padding`。
2. **❌ 在 Play 模式里用 `<grid>` 或把变量叫内置函数名** → **✅** Play 多栏用 `<columns>`（不是 `<grid>`）；状态/派生变量避开 `sum`/`min`/`max`/`avg`/`len`/`round`/`range`（改用 `winSum`/`total`/`cnt`）。
3. **❌ `<card>` 里写 `<note>` 不给 `id` 或误以为 `<title>` 永远置顶** → **✅** `<card>` 内 `<svg>` 放 `<title>` 前会按原序渲染；`<title>` 支持 `size="sm|md|lg|xl"` 和 `align`；`<note>` 省略 `id` 时会自动兜底但有稳定交互时建议显式标 `id`。
4. **❌ `<svg>` 大画布配小字，或浅色固定底配 `var(--ink)`** → **✅** 整宽图用 `viewBox="0 0 660 H"` + `font-size="12–15"`；面板填充用 `color-mix(in srgb, <色> 14%, var(--paper, #faf9f5))`，保证亮/暗模式均清晰可读。
5. **❌ `<svg>` 弧线穿过文字，或绿线复用橙箭头** → **✅** 弧线标注放凸侧外缘且净距 `>= 14`；不同颜色连线配各自 `<marker>`（引擎自动隔离局部 `#id`）。
6. **❌ `<svg>` 漏写 `viewBox` 或使用禁止标签** → **✅** 必填正数 `viewBox`；禁止 `<script>`、`<foreignObject>`、`<image>`、`<style>`、动画与外链 URL；所有引用仅限 `#local-id`。
7. **❌ 给短流程 `row` 强加 `wrap="nowrap"`** → **✅** 流程保持默认 `wrap`（窄屏自动转纵排、右箭头自动转向下）；`wrap="nowrap"` 只用于局部 `icon-rail` 或标题+徽标行。
8. **❌ 手工覆写整篇文章或漏传 `--base`** → **✅** 严格走下方 4 步工作流，保留原文与围栏外全部字节。

## 四、写入、校验与排错（详见 `references/workflow.md`）

```sh
# 1. 扫描目标文章，取得行号/id、原完整围栏 base hash 与原文
node .agents/skills/garden-compose/scripts/scan.mjs content/posts/post.md
# 2. 将完整候选围栏写入临时文件（如 /tmp/replacement.md）
# 3. 带原 base hash 单块写回（有稳定 id 用 --id ID 替代 --at LINE）
node .agents/skills/garden-compose/scripts/apply.mjs content/posts/post.md --at LINE --base HASH --file /tmp/replacement.md
# 4. 权威校验（可选：有内部约束卡时另跑 scripts/lint-layout.mjs）
node .agents/skills/garden-compose/scripts/check.mjs content/posts/post.md
```

**高频错误码速查**：
- `compose-uncompiled`：围栏里还是纯自然语言草稿 → 保留 `<intent>原文</intent>` 并在其后补全编译后的标签。
- `compose-invalid`：未知静态标签或属性（如 `direction`/`bg`/`space`）→ 按报错提示换成合法标签/属性。
- `compose-svg`：`<svg>` 缺正数 `viewBox`、含禁标签（`script`/`foreignObject`/`style`）或外链 URL → 按 `references/svg-patterns.md` 修正。
- `compose-content`：`<markdown>`/`<html>` 岛含非法标签/属性/事件 → 移除脚本与未放行样式。
- `compose-dil` / `ui-expr`：Play 语法或表达式越界（或变量撞名 `sum`/`min`/`max`）→ 只用受限表达式并重命名变量。
- `ui-prop` / `ui-children` / `ui-bind`：Play 组件属性、子项或状态绑定不合法 → 查 `references/static-play.md` 或 `npx --no-install garden ui schema`。

## 五、交付报告边界

先测宿主可用宽度与各层 padding，不把主题挤压误诊为原文过长；正文默认继承文章字体/字号/行高。按 `references/mobile-contract.md` 验窄屏/放大正文及完整主题亮暗双色（交互与 `<sandbox>` 另验首页 Link 进入、返回再进、后退/前进与直接链接）。分别报告：结构/解析、渲染、浏览器几何/交互；缺少对应证据就写**未验证**。脚本仅使用本地已安装引擎，不下载包、不默认调用模型。
