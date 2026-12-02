# SVG Patterns · 自定义 2D 矢量图骨架库

当文章需要**空间/几何示意图**（滑动窗口、内存指针、环形缓冲、弧线状态机、纵轴分支轨、透视分层）时，用 Compose 承载图题与说明，用安全 `<svg viewBox="...">` 画几何图形。不要从零盲算坐标——选最接近的骨架，直接替换节点坐标与短标注。

## 5 条出图铁律（缺一不可）

1. **`viewBox` 与字号**：整宽图用 `viewBox="0 0 660 H"`（三栏小图 `0 0 220 H`），主标注 `font-size="13"`～`14`、次标注 `11`～`12`，四周留白 `>= 18`。禁止大画布（如 `1400` 宽）配小字。
2. **亮/暗双主题色板**（严禁浅色固定底配 `var(--ink)`）：
   - 主线/主字：`var(--ink, #1c1b18)`，次字：`var(--ink-2, #5e5a52)`，细框线：`var(--rule, #d8d3c8)`，光晕/挖空：`var(--paper, #faf9f5)`
   - 中性面板：`color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))`
   - 强调面板：`color-mix(in srgb, #c85a32 14%, var(--paper, #faf9f5))`（赤陶 `#c85a32` / 森林绿 `#2d7a4d` / 群青 `#3b6ea8` / 琥珀 `#b87818`）
3. **箭头按色配 `<marker>`**：用 `orient="auto"` 的 `<marker>`，不同颜色连线配各自 `<marker>`（如 `#arr-ink`、`#arr-accent`、`#arr-green`）；引擎会自动重写局部 `#id`，多图同名不冲突。
4. **文字居中与防遮挡**：框/圆内文字统一 `text-anchor="middle" dominant-baseline="central"`；弧线标注放**凸侧外缘且净距 `>= 14`**；压在线上的圆点加 `stroke="var(--paper, #faf9f5)" stroke-width="2.5"`。
5. **Play 模式支持响应式 `<svg>`**：在 Play 块内，可在 `<svg>` 的属性、引号路径 `d="M {x} ..."` 或文本节点中直接写 `{expr}`，拖拽 `<slider>` 时 SVG 会实时重算并重绘。

---

## 1. 滑动窗口 / 数组区间（静态）

```garden compose
<figure frame="none">
<stack gap={2}>
  <title size="lg">定长滑动窗口（k = 3）</title>
  <svg viewBox="0 0 660 190">
    <defs>
      <marker id="arr-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
        <path d="M1 1.5 L8.5 5 L1 8.5 Z" fill="#c85a32"/>
      </marker>
    </defs>
    <!-- 6 个数组格：起始 x=78，宽 80，高 48，步长 84 -->
    <g font-family="ui-monospace, SFMono-Regular, monospace" font-size="14" font-weight="600" text-anchor="middle" dominant-baseline="central">
      <rect x="78" y="64" width="80" height="48" rx="7" fill="color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))" stroke="var(--rule, #d8d3c8)" stroke-width="1.2"/>
      <text x="118" y="88" fill="var(--ink-2, #5e5a52)">2</text>
      <rect x="162" y="64" width="80" height="48" rx="7" fill="color-mix(in srgb, #c85a32 14%, var(--paper, #faf9f5))" stroke="#c85a32" stroke-width="1.5"/>
      <text x="202" y="88" fill="var(--ink, #1c1b18)">5</text>
      <rect x="246" y="64" width="80" height="48" rx="7" fill="color-mix(in srgb, #c85a32 14%, var(--paper, #faf9f5))" stroke="#c85a32" stroke-width="1.5"/>
      <text x="286" y="88" fill="var(--ink, #1c1b18)">1</text>
      <rect x="330" y="64" width="80" height="48" rx="7" fill="color-mix(in srgb, #c85a32 14%, var(--paper, #faf9f5))" stroke="#c85a32" stroke-width="1.5"/>
      <text x="370" y="88" fill="var(--ink, #1c1b18)">8</text>
      <rect x="414" y="64" width="80" height="48" rx="7" fill="color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))" stroke="var(--rule, #d8d3c8)" stroke-width="1.2"/>
      <text x="454" y="88" fill="var(--ink-2, #5e5a52)">3</text>
      <rect x="498" y="64" width="80" height="48" rx="7" fill="color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))" stroke="var(--rule, #d8d3c8)" stroke-width="1.2"/>
      <text x="538" y="88" fill="var(--ink-2, #5e5a52)">4</text>
    </g>
    <!-- 窗口外框与滑动箭头 -->
    <rect x="155" y="57" width="262" height="62" rx="11" fill="none" stroke="#c85a32" stroke-width="2" stroke-dasharray="5 4"/>
    <path d="M 286 38 L 364 38" stroke="#c85a32" stroke-width="1.8" marker-end="url(#arr-a)"/>
    <text x="286" y="24" font-size="12" font-weight="600" fill="#c85a32" text-anchor="middle">窗口右移 +1：出 5，入 3</text>
    <!-- 下标与左右指针 -->
    <g font-size="12" fill="var(--ink-2, #5e5a52)" text-anchor="middle">
      <text x="202" y="142" fill="#c85a32" font-weight="600">L = 1</text>
      <text x="370" y="142" fill="#c85a32" font-weight="600">R = 3</text>
      <text x="286" y="168">窗口和 = 5 + 1 + 8 = 14</text>
    </g>
  </svg>
</stack>
</figure>
```

---

## 2. 响应式滑动窗口（Play 模式滑块实时驱动 `<svg>`）

变量名避开内置函数 `sum`/`min`/`max`/`len`/`round`/`range`（示例用 `winSum`）。

```garden compose
caption: 拖动起点观察定长窗口（k = 3）实时滑动
frame: none
---
{@body
  const [left, setLeft] = DIL.useState(1);
  const winX = 72 + left * 84;
  const ptrL = 118 + left * 84;
  const ptrR = ptrL + 168;
  const winSum = left === 0 ? 8 : (left === 1 ? 14 : (left === 2 ? 12 : 15));
}
<stack gap={2}>
  <slider label="窗口左边界 L" value={left} onChange={setLeft} min={0} max={3} step={1} />
  <svg viewBox="0 0 660 156">
    <g font-family="ui-monospace, SFMono-Regular, monospace" font-size="14" font-weight="600" text-anchor="middle" dominant-baseline="central">
      <rect x="78" y="34" width="80" height="46" rx="7" fill="color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))" stroke="var(--rule, #d8d3c8)" stroke-width="1.2"/>
      <text x="118" y="57" fill="var(--ink, #1c1b18)">2</text>
      <rect x="162" y="34" width="80" height="46" rx="7" fill="color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))" stroke="var(--rule, #d8d3c8)" stroke-width="1.2"/>
      <text x="202" y="57" fill="var(--ink, #1c1b18)">5</text>
      <rect x="246" y="34" width="80" height="46" rx="7" fill="color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))" stroke="var(--rule, #d8d3c8)" stroke-width="1.2"/>
      <text x="286" y="57" fill="var(--ink, #1c1b18)">1</text>
      <rect x="330" y="34" width="80" height="46" rx="7" fill="color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))" stroke="var(--rule, #d8d3c8)" stroke-width="1.2"/>
      <text x="370" y="57" fill="var(--ink, #1c1b18)">8</text>
      <rect x="414" y="34" width="80" height="46" rx="7" fill="color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))" stroke="var(--rule, #d8d3c8)" stroke-width="1.2"/>
      <text x="454" y="57" fill="var(--ink, #1c1b18)">3</text>
      <rect x="498" y="34" width="80" height="46" rx="7" fill="color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))" stroke="var(--rule, #d8d3c8)" stroke-width="1.2"/>
      <text x="538" y="57" fill="var(--ink, #1c1b18)">4</text>
    </g>
    <rect x={winX} y="27" width="260" height="60" rx="10" fill="color-mix(in srgb, #c85a32 13%, transparent)" stroke="#c85a32" stroke-width="2.2"/>
    <text x={ptrL} y="108" font-size="12" font-weight="600" fill="#c85a32" text-anchor="middle">L = {left}</text>
    <text x={ptrR} y="108" font-size="12" font-weight="600" fill="#c85a32" text-anchor="middle">R = {left + 2}</text>
    <text x="330" y="138" font-size="13" font-weight="600" fill="var(--ink, #1c1b18)" text-anchor="middle">当前窗口区间 [{left}, {left + 2}] · 窗口和 = {winSum}</text>
  </svg>
</stack>
```

---

## 3. 内存指针布局（Stack → Heap）

```garden compose
<figure frame="none">
<svg viewBox="0 0 660 210">
  <defs>
    <marker id="arr-p" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M1 1.5 L8.5 5 L1 8.5 Z" fill="#3b6ea8"/>
    </marker>
  </defs>
  <!-- 左侧栈帧 -->
  <text x="115" y="26" font-size="13" font-weight="700" fill="var(--ink, #1c1b18)" text-anchor="middle">Stack（SliceHeader）</text>
  <rect x="30" y="42" width="170" height="120" rx="9" fill="color-mix(in srgb, var(--ink, #1c1b18) 5%, var(--paper, #faf9f5))" stroke="var(--rule, #d8d3c8)" stroke-width="1.2"/>
  <line x1="30" y1="82" x2="200" y2="82" stroke="var(--rule, #d8d3c8)"/>
  <line x1="30" y1="122" x2="200" y2="122" stroke="var(--rule, #d8d3c8)"/>
  <g font-family="ui-monospace, monospace" font-size="12" fill="var(--ink, #1c1b18)" dominant-baseline="central">
    <text x="44" y="62">Data: 0xc00010</text>
    <text x="44" y="102">Len:  3</text>
    <text x="44" y="142">Cap:  5</text>
  </g>
  <circle cx="192" cy="62" r="4" fill="#3b6ea8"/>
  <!-- 弯曲指针箭头 -->
  <path d="M 196 62 C 256 62, 260 98, 304 98" fill="none" stroke="#3b6ea8" stroke-width="2" marker-end="url(#arr-p)"/>
  <text x="252" y="54" font-size="11" fill="#3b6ea8" text-anchor="middle">指向底层数组</text>
  <!-- 右侧堆数组 -->
  <text x="470" y="26" font-size="13" font-weight="700" fill="var(--ink, #1c1b18)" text-anchor="middle">Heap（底层连续数组）</text>
  <g font-family="ui-monospace, monospace" font-size="13" text-anchor="middle" dominant-baseline="central">
    <rect x="312" y="74" width="60" height="48" rx="6" fill="color-mix(in srgb, #2d7a4d 14%, var(--paper, #faf9f5))" stroke="#2d7a4d" stroke-width="1.4"/>
    <text x="342" y="98" fill="var(--ink, #1c1b18)">10</text>
    <rect x="376" y="74" width="60" height="48" rx="6" fill="color-mix(in srgb, #2d7a4d 14%, var(--paper, #faf9f5))" stroke="#2d7a4d" stroke-width="1.4"/>
    <text x="406" y="98" fill="var(--ink, #1c1b18)">20</text>
    <rect x="440" y="74" width="60" height="48" rx="6" fill="color-mix(in srgb, #2d7a4d 14%, var(--paper, #faf9f5))" stroke="#2d7a4d" stroke-width="1.4"/>
    <text x="470" y="98" fill="var(--ink, #1c1b18)">30</text>
    <rect x="504" y="74" width="60" height="48" rx="6" fill="none" stroke="var(--rule, #d8d3c8)" stroke-dasharray="4 3"/>
    <text x="534" y="98" fill="var(--ink-2, #5e5a52)">0</text>
    <rect x="568" y="74" width="60" height="48" rx="6" fill="none" stroke="var(--rule, #d8d3c8)" stroke-dasharray="4 3"/>
    <text x="598" y="98" fill="var(--ink-2, #5e5a52)">0</text>
  </g>
  <!-- 下括号标注 len 与 cap -->
  <path d="M 314 134 L 314 142 L 498 142 L 498 134" fill="none" stroke="#2d7a4d" stroke-width="1.5"/>
  <text x="406" y="160" font-size="12" fill="#2d7a4d" font-weight="600" text-anchor="middle">len = 3（可读）</text>
  <path d="M 314 170 L 314 178 L 626 178 L 626 170" fill="none" stroke="var(--ink-2, #5e5a52)" stroke-width="1.2"/>
  <text x="470" y="196" font-size="11" fill="var(--ink-2, #5e5a52)" text-anchor="middle">cap = 5（已分配容量）</text>
</svg>
</figure>
```

---

## 4. 三态弧线状态机（标注全部置于弧线凸侧外缘）

```garden compose
<figure frame="none">
<svg viewBox="0 0 660 240">
  <defs>
    <marker id="arr-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M1 1.5 L8.5 5 L1 8.5 Z" fill="#2d7a4d"/>
    </marker>
    <marker id="arr-warn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M1 1.5 L8.5 5 L1 8.5 Z" fill="#c85a32"/>
    </marker>
    <marker id="arr-info" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
      <path d="M1 1.5 L8.5 5 L1 8.5 Z" fill="#3b6ea8"/>
    </marker>
  </defs>
  <!-- 三个状态节点 -->
  <g font-size="13" font-weight="600" text-anchor="middle" dominant-baseline="central">
    <rect x="46" y="96" width="128" height="48" rx="24" fill="color-mix(in srgb, #2d7a4d 14%, var(--paper, #faf9f5))" stroke="#2d7a4d" stroke-width="1.6"/>
    <text x="110" y="120" fill="var(--ink, #1c1b18)">Closed 正常</text>
    <rect x="266" y="96" width="128" height="48" rx="24" fill="color-mix(in srgb, #c85a32 14%, var(--paper, #faf9f5))" stroke="#c85a32" stroke-width="1.6"/>
    <text x="330" y="120" fill="var(--ink, #1c1b18)">Open 熔断</text>
    <rect x="486" y="96" width="128" height="48" rx="24" fill="color-mix(in srgb, #3b6ea8 14%, var(--paper, #faf9f5))" stroke="#3b6ea8" stroke-width="1.6"/>
    <text x="550" y="120" fill="var(--ink, #1c1b18)">Half-Open 探测</text>
  </g>
  <!-- 节点间转换弧线与外缘标注（净距 >= 16） -->
  <path d="M 176 120 L 258 120" stroke="#c85a32" stroke-width="1.8" marker-end="url(#arr-warn)"/>
  <text x="217" y="104" font-size="11" fill="#c85a32" text-anchor="middle">错误率超阈值</text>
  <path d="M 396 120 L 478 120" stroke="#3b6ea8" stroke-width="1.8" marker-end="url(#arr-info)"/>
  <text x="437" y="104" font-size="11" fill="#3b6ea8" text-anchor="middle">冷却超时</text>
  <!-- 上弧：探测成功回 Closed -->
  <path d="M 550 94 Q 330 22, 118 92" fill="none" stroke="#2d7a4d" stroke-width="1.8" marker-end="url(#arr-ok)"/>
  <text x="330" y="38" font-size="12" font-weight="600" fill="#2d7a4d" text-anchor="middle">探测连续成功 → 恢复放行</text>
  <!-- 下弧：探测失败回 Open -->
  <path d="M 550 146 Q 440 202, 336 149" fill="none" stroke="#c85a32" stroke-width="1.6" stroke-dasharray="5 4" marker-end="url(#arr-warn)"/>
  <text x="440" y="210" font-size="11" fill="#c85a32" text-anchor="middle">探测失败 → 重置冷却</text>
</svg>
</figure>
```

---

## 5. 环形缓冲区 / 极坐标圆盘（6 等分快速参考）

圆心 `(330, 145)`、外半径 `96`、内半径 `56` 时，60° 扇区端点可直接复用（12 点起顺时针）：
- 0° `(330, 49)` / `(330, 89)` · 60° `(413, 97)` / `(378, 117)` · 120° `(413, 193)` / `(378, 173)`
- 180° `(330, 241)` / `(330, 201)` · 240° `(247, 193)` / `(282, 173)` · 300° `(247, 97)` / `(282, 117)`

```garden compose
<figure frame="none">
<svg viewBox="0 0 660 280">
  <!-- 基础环 -->
  <circle cx="330" cy="145" r="96" fill="none" stroke="var(--rule, #d8d3c8)" stroke-width="1.2"/>
  <circle cx="330" cy="145" r="56" fill="none" stroke="var(--rule, #d8d3c8)" stroke-width="1.2"/>
  <!-- 3 个已写扇区（0°→180°） -->
  <path d="M 330 49 A 96 96 0 0 1 330 241 L 330 201 A 56 56 0 0 0 330 89 Z" fill="color-mix(in srgb, #2d7a4d 16%, var(--paper, #faf9f5))" stroke="#2d7a4d" stroke-width="1.5"/>
  <!-- 6 条等分线 -->
  <g stroke="var(--rule, #d8d3c8)" stroke-width="1">
    <line x1="330" y1="49" x2="330" y2="89"/>
    <line x1="413" y1="97" x2="378" y2="117"/>
    <line x1="413" y1="193" x2="378" y2="173"/>
    <line x1="330" y1="241" x2="330" y2="201"/>
    <line x1="247" y1="193" x2="282" y2="173"/>
    <line x1="247" y1="97" x2="282" y2="117"/>
  </g>
  <!-- 指针与中心状态 -->
  <text x="330" y="138" font-size="13" font-weight="700" fill="var(--ink, #1c1b18)" text-anchor="middle">Ring Buffer</text>
  <text x="330" y="158" font-size="11" fill="var(--ink-2, #5e5a52)" text-anchor="middle">已用 3 / 6 槽</text>
  <text x="330" y="30" font-size="12" font-weight="600" fill="#2d7a4d" text-anchor="middle">read_idx = 0</text>
  <text x="330" y="264" font-size="12" font-weight="600" fill="#c85a32" text-anchor="middle">write_idx = 3</text>
</svg>
</figure>
```

---

## 6. 纵轴分支轨（主干 + 特性分支）

```garden compose
<figure frame="none">
<svg viewBox="0 0 660 220">
  <!-- 主干线与分支弧 -->
  <line x1="150" y1="30" x2="150" y2="194" stroke="var(--ink, #1c1b18)" stroke-width="2.2"/>
  <path d="M 150 68 C 195 68, 220 90, 220 112 L 220 132 C 220 156, 195 174, 150 174" fill="none" stroke="#c85a32" stroke-width="2"/>
  <!-- 光晕节点圆点 -->
  <g stroke="var(--paper, #faf9f5)" stroke-width="2.5">
    <circle cx="150" cy="44" r="6" fill="var(--ink, #1c1b18)"/>
    <circle cx="150" cy="68" r="6" fill="var(--ink, #1c1b18)"/>
    <circle cx="220" cy="112" r="6" fill="#c85a32"/>
    <circle cx="220" cy="136" r="6" fill="#c85a32"/>
    <circle cx="150" cy="174" r="6" fill="#2d7a4d"/>
  </g>
  <!-- 节点右侧说明 -->
  <g font-size="13" fill="var(--ink, #1c1b18)" dominant-baseline="central">
    <text x="172" y="44">main · 发布基线 v1.0</text>
    <text x="242" y="112" fill="#c85a32" font-weight="600">feat · 提交 A（新增 SVG 渲染）</text>
    <text x="242" y="136" fill="#c85a32">feat · 提交 B（补充边界单测）</text>
    <text x="172" y="174" fill="#2d7a4d" font-weight="600">main · 合并并打标 v1.1</text>
  </g>
</svg>
</figure>
```
