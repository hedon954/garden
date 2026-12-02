# Minimal examples · 最小样例

## Static two-card composition / 两卡片

```garden compose
<intent>用两张卡片区分认证结果与资源访问能力。</intent>
<grid cols={2} gap={3}>
  <card padding={3} radius="lg" border="subtle" color="#17324d" backgroundColor="#eaf3ff">
    <title>ID Token</title>
    <text>证明用户的认证结果</text>
    <caption>Audience: Client / RP</caption>
  </card>
  <card padding={3} radius="lg" border="subtle" color="#17452c" backgroundColor="#eaf8ef">
    <title>Access Token</title>
    <text>代表获授予的资源访问能力</text>
    <caption>Audience: Resource Server</caption>
  </card>
</grid>
```

The example demonstrates native generic layout and custom colors, not a new compare-specific renderer or a claim about exact responsive pixel parity.

Those hex fills stay light in dark mode. They are readable here only because each card sets its own dark `color`. A light `backgroundColor` without `color` is the failure in issue screenshots: dark-mode `--ink` sits on the pastel. Prefer theme surfaces when the diagram should sit in both themes: `background="surface-accent"` and `background="surface-tip"` on the same cards, without a light hex fill.

## Play / 可调参数

```garden compose #compose-seats
caption: 调席位，月费随公式变化。
intent: |
  读者调整席位数，查看按每席 24 USD 计算的月费。
---
{@body const [seats, setSeats] = DIL.useState(3)}
{@body const total = seats * 24}
<slider min={1} max={12} value={seats} onChange={setSeats} label="席位" />
<stat label="月费" value={total} unit="USD" />
```

For charts use current prompt/catalog and the engine handbook Compose chart examples. Play supports palette series/categorical, yStep, overflow expand/clip, legend auto/show/hide and legendPosition top/bottom; do not assume static diagram controls have live state.

## Rich article content / 富文本

完整 Markdown 和安全 HTML 用内容岛，不在行内 text 中模拟块结构。允许范围以 schema 的 content 字段为准；可执行演示用同入口的 sandbox。

```garden compose
<figure frame="none">
<markdown>
### Explicit test content

**Bold**, _emphasis_, `code`, [link](https://example.com), ~~strike~~ and <u>underline</u>.

- Full Markdown list
- Second item

<details><summary>Details</summary><p>Safe article HTML.</p></details>
</markdown>
</figure>
```

## Custom 2D vector schematic / 自定义矢量图

用于斜切分层、跨层轨迹或盒内原理等盒模型难以表达的静态 2D 矢量图；必须提供正数 `viewBox`，优先使用 `var(--ink)` / `var(--paper)` / `color-mix(...)` 以跟随明暗主题。

```garden compose
<figure>
<stack gap={1}>
  <title>Layered checks with rollback</title>
  <text tone="muted" size="sm">Minimal safe static SVG vector island</text>
  <svg viewBox="0 0 480 150" role="img" aria-label="Two defense layers with rollback">
    <polygon points="48,28 280,28 250,52 18,52" fill="color-mix(in srgb, var(--ink, #1c1b18) 11%, var(--paper, #faf9f5))" stroke="color-mix(in srgb, var(--ink, #1c1b18) 28%, var(--paper, #faf9f5))"/>
    <ellipse cx="150" cy="40" rx="14" ry="4.5" fill="var(--paper, #faf9f5)" stroke="color-mix(in srgb, var(--ink, #1c1b18) 28%, var(--paper, #faf9f5))"/>
    <text x="300" y="45" font-size="14" fill="var(--ink, #1c1b18)">verification</text>
    <polygon points="48,78 280,78 250,102 18,102" fill="color-mix(in srgb, var(--ink, #1c1b18) 11%, var(--paper, #faf9f5))" stroke="color-mix(in srgb, var(--ink, #1c1b18) 28%, var(--paper, #faf9f5))"/>
    <ellipse cx="150" cy="90" rx="14" ry="4.5" fill="var(--paper, #faf9f5)" stroke="color-mix(in srgb, var(--ink, #1c1b18) 28%, var(--paper, #faf9f5))"/>
    <text x="300" y="95" font-size="14" fill="var(--ink, #1c1b18)">human approval</text>
    <line x1="150" y1="10" x2="150" y2="128" stroke="#c85a32" stroke-width="1.5" stroke-dasharray="4 3"/>
    <path d="M 110 122 Q 150 144 190 122" fill="none" stroke="#c85a32" stroke-width="1.5"/>
    <circle cx="150" cy="134" r="5" fill="#c85a32" stroke="var(--paper, #faf9f5)" stroke-width="2"/>
    <text x="300" y="138" font-size="14" font-weight="600" fill="#c85a32">fast rollback</text>
  </svg>
</stack>
</figure>
```
