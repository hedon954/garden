# Compose 设计 token

颜色只引用 Garden 主题变量（Claude 博客纸色），`compose.css` 内禁止硬编码色值。

## 纸面与墨水（主题）

| 语义 | Light | Dark |
| --- | --- | --- |
| `--paper` | `#FAF9F5` | `rgb(31,30,29)` |
| `--ink` | `rgb(27,26,24)` | `rgb(238,236,231)` |
| `--well` / `--paper-deep` | 略深纸面 | 略浅暗面 |
| `--rule` / `--rule-strong` | 浅线 | 暗线 |
| `--muted` | 次要字色 | 次要字色 |
| `--flow` / `--flow-back` | 前向/回向强调（蓝/绿语义槽） | 同 |

## 间距 `padding` / `gap`（0–4）

刻度 **4px × n**（与 ChatGPT DIL 实证一致）：

| 值 | 像素 |
| --- | --- |
| 0 | 0 |
| 1 | 4 |
| 2 | 8 |
| 3 | 12 |
| 4 | 16 |

写法：`padding={3}` 或 `gap="2"`。

用途约定（治根，别把场景栈压成 4px）：

- `gap={0}` / `{1}`：芯片内部（日期↔图标、紧凑 pad）
- `gap≥{2}` / `{3}`：场景级 `stack`（标题 → 日列 → 图例 → 脚注）要有呼吸感；`gap={1}` 只有 4px，会把整块挤扁

日期行（无论几天）等宽 `flex:1` 撑满横幅，含空日 `frame="text"`。图例行才用 `justify="between"`：左 caption、右 tip。脚注 caption 里的 `* 假设…` 会保留前导星号（phrasing 叶子不剥列表标记）。

## 表面 `background`

| Token | 映射 |
| --- | --- |
| `surface` / `paper` | `var(--paper)` |
| `surface-secondary` / `well` | `var(--well)` |
| `surface-accent` | flow 浅混 |
| `surface-tip` | flow-back 浅混 |
| `surface-muted` | ink 浅混 |
| `transparent` | 透明 |

也可继续用 `tone="accent|tip|muted|plain"`（与 frame 组合）。新图优先 `background`，旧图的 `tone` 仍有效。

## 字面色不跟主题

`color` / `backgroundColor` 和 HTML 里的 hex 是固定色。暗色 `--ink` 接近白色。浅色不透明底若不写字色，字会铺在浅底上，看不清。

渲染只做一件补救：不透明的 hex、rgb/hsl、命名色底，在没有字色时配上对比前景（浅底 `#1b1a18`，深底 `#eeece7`）。半透明、`transparent`、`var()`、`color-mix()` 保持主题字色。色块不会因此变成暗色表面。

图要同时属于亮色和暗色时，用上一节的 `background` token。HTML 岛把色相混进纸面：`color-mix(in srgb, #3aa89a 16%, var(--paper))`，文字用 `var(--ink)`。

## 圆角 `radius`

`none` | `sm` | `md` | `lg` | `xl` | `full`

## 尺寸 `size`

`sm` | `md` | `lg` | `xl` — 影响卡内边距或字号。

## 边框 `border`

`true` / `strong` | `subtle` | `none` / `false`

## 对齐

- `align`：`start` | `center` | `end` | `stretch`
- `justify`（row）：`start` | `center` | `end` | `between` | `around`
- `wrap`：`wrap` | `nowrap`
