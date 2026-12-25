---
title: 智能 UI
navTitle: 智能 UI
description: 用一个 garden compose 围栏写出结构图、可调参数图表、自定义 2D 矢量图（支持滑杆联动）与离线小工具；附 21 种常用图示与在线演练场。
section: components
order: 35
---

## 写文章时你会用到什么

平时写文章，大部分内容用普通 Markdown 就够了。只有当下面几件事用文字讲起来费劲时，才需要 `garden compose`：

- **讲清模块关系或对比**：多层架构、请求时序、方案对比、带图标的多段要点。
- **让读者亲手调参数**：拖动滑杆或切换档位，直接看到公式结果、柱状图或曲线跟着变。
- **画自由 2D 几何图**：滑动窗口、内存指针、环形缓冲区、状态机弧线、纵轴分支轨——既可以画静态图，也可以在 Play 模式里让滑杆直接驱动图形移动。
- **嵌一个独立小工具**：离线运行的交互画布（`<sandbox>`）。

**你不需要背标签。** 在文章里开一个 ```` ```garden compose ```` 围栏，用自然语言写清你想展示的内容（或在 Typora / VS Code / Cursor 里敲 `/garden` 挑一种模板），交给 AI 编译即可。如果你好奇底层编译管线与安全白名单，可以看 [架构与内部机制](/garden/design/internals/)。

---

## 一、常见写法与页面真实效果

### 1. 静态关系图与情境选择卡

不涉及参数计算时，直接用语义标签即可。比如 `<relations>` 画节点之间的耦合关系，`<choices>` 让读者点选场景看建议。这类内容在构建期直接生成语义 HTML，不依赖额外脚本：

````markdown
```garden compose
<figure frame="none">
  <relations caption="点击任意节点，高亮查看它在研发流程中的上下游连接关系。">
    <entity title="真实需求"><text>从线上痛点提取最小改动</text></entity>
    <entity title="方案收敛"><text>明确边界与不做的事</text></entity>
    <entity title="实现预检"><text>通过静态检查与回归门禁</text></entity>
    <entity title="灰度观测"><text>收集指标反哺下一轮需求</text></entity>
    <edge from={1} to={2} label="约束范围" />
    <edge from={2} to={3} label="编码落地" />
    <edge from={3} to={4} label="上线验证" />
    <edge from={4} to={1} style="dashed" label="反馈修正" />
  </relations>
</figure>
```

```garden compose
<figure frame="none">
  <choices title="这张图该选静态还是交互？" caption="点击任一选项查看建议。">
    <choice-option icon="layers" value="静态说明图" label="展示固定架构层次或职责分工" reply="直接用静态模式（如分层图、关联图、时序泳道）：首屏一眼看全，读者不用额外操作。">
      <text>读者不需要改数字，重点是一眼看清模块关系</text>
    </choice-option>
    <choice-option icon="chart" value="Play 交互模式" label="结论随输入规模或权重变化" reply="用 Play 模式（滑杆 + 指标/图表）：默认先给出一组典型结果，读者可以自己拖动验证边界。">
      <text>有两个以上可调变量，举一个固定例子不够</text>
    </choice-option>
    <choice-option none label="只是一段普通先后步骤" reply="普通有序列表或几行 Mermaid 就够了，不必上组件。" />
  </choices>
</figure>
```
````

<div data-doc-showcase="静态关系图与情境选择卡（直接点击节点或卡片试试）">

```garden compose
<figure frame="none">
  <relations caption="点击任意节点，高亮查看它在研发流程中的上下游连接关系。">
    <entity title="真实需求"><text>从线上痛点提取最小改动</text></entity>
    <entity title="方案收敛"><text>明确边界与不做的事</text></entity>
    <entity title="实现预检"><text>通过静态检查与回归门禁</text></entity>
    <entity title="灰度观测"><text>收集指标反哺下一轮需求</text></entity>
    <edge from={1} to={2} label="约束范围" />
    <edge from={2} to={3} label="编码落地" />
    <edge from={3} to={4} label="上线验证" />
    <edge from={4} to={1} style="dashed" label="反馈修正" />
  </relations>
</figure>
```

```garden compose
<figure frame="none">
  <choices title="这张图该选静态还是交互？" caption="点击任一选项查看建议。">
    <choice-option icon="layers" value="静态说明图" label="展示固定架构层次或职责分工" reply="直接用静态模式（如分层图、关联图、时序泳道）：首屏一眼看全，读者不用额外操作。">
      <text>读者不需要改数字，重点是一眼看清模块关系</text>
    </choice-option>
    <choice-option icon="chart" value="Play 交互模式" label="结论随输入规模或权重变化" reply="用 Play 模式（滑杆 + 指标/图表）：默认先给出一组典型结果，读者可以自己拖动验证边界。">
      <text>有两个以上可调变量，举一个固定例子不够</text>
    </choice-option>
    <choice-option none label="只是一段普通先后步骤" reply="普通有序列表或几行 Mermaid 就够了，不必上组件。" />
  </choices>
</figure>
```

</div>

---

### 2. 可调参数与图表（Play 模式）

在围栏顶部写可选的 `caption` / `frame` 与 `---`，下面用 `{@body}` 声明状态和计算公式，再把变量绑到 `<choice>`、`<slider>`、`<chart>` 和 `<stat>`。图本身已经说清楚时可以不写 `caption`。你可以把多条声明合写在一个 `{@body ...}` 里，也可以拆成多行：

````markdown
```garden compose #doc-fusion-demo
caption: 拖动个性化权重或切换档位，观察五个时段的推荐命中概率和峰值时段。
frame: none
---
{@body
  const [w, setW] = DIL.useState(45);
  const a = w / 100;
  const p08 = a * 0.06 + (1 - a) * 0.14;
  const p12 = a * 0.14 + (1 - a) * 0.24;
  const p18 = a * 0.18 + (1 - a) * 0.25;
  const p20 = a * 0.44 + (1 - a) * 0.25;
  const p22 = a * 0.18 + (1 - a) * 0.12;
  const rows = [{ h: "08:00", p: p08 }, { h: "12:00", p: p12 }, { h: "18:00", p: p18 }, { h: "20:00", p: p20 }, { h: "22:00", p: p22 }];
  const peak = max(p08, p12, p18, p20, p22);
  const best = p20 == peak ? "20:00" : (p18 == peak ? "18:00" : (p12 == peak ? "12:00" : "08:00"));
}

<choice value={w} onChange={setW} label="权重快捷档位" options={[{ value: 0, label: "0% 全局基线" }, { value: 45, label: "45% 均衡融合" }, { value: 100, label: "100% 个人偏好" }]} />
<slider min={0} max={100} value={w} onChange={setW} label="个人历史活跃权重" unit="%" />
<chart legend="show" legendPosition="bottom" data={rows} x={h} palette="categorical" yLabel="融合活跃概率" yFormat="percent" yMin={0} yMax={0.48} overflow="expand" height={240}>
  <bar y={p} label="融合后推送命中概率" tone="accent" />
</chart>
<stat label="当前最优触达时段" value={best} />
```
````

<div data-doc-showcase="Play 参数调节与图表（拖动滑杆或切换档位试试）">

```garden compose #doc-fusion-demo-live
caption: 拖动个性化权重或切换档位，观察五个时段的推荐命中概率和峰值时段。
frame: none
---
{@body
  const [w, setW] = DIL.useState(45);
  const a = w / 100;
  const p08 = a * 0.06 + (1 - a) * 0.14;
  const p12 = a * 0.14 + (1 - a) * 0.24;
  const p18 = a * 0.18 + (1 - a) * 0.25;
  const p20 = a * 0.44 + (1 - a) * 0.25;
  const p22 = a * 0.18 + (1 - a) * 0.12;
  const rows = [{ h: "08:00", p: p08 }, { h: "12:00", p: p12 }, { h: "18:00", p: p18 }, { h: "20:00", p: p20 }, { h: "22:00", p: p22 }];
  const peak = max(p08, p12, p18, p20, p22);
  const best = p20 == peak ? "20:00" : (p18 == peak ? "18:00" : (p12 == peak ? "12:00" : "08:00"));
}

<choice value={w} onChange={setW} label="权重快捷档位" options={[{ value: 0, label: "0% 全局基线" }, { value: 45, label: "45% 均衡融合" }, { value: 100, label: "100% 个人偏好" }]} />
<slider min={0} max={100} value={w} onChange={setW} label="个人历史活跃权重" unit="%" />
<chart legend="show" legendPosition="bottom" data={rows} x={h} palette="categorical" yLabel="融合活跃概率" yFormat="percent" yMin={0} yMax={0.48} overflow="expand" height={240}>
  <bar y={p} label="融合后推送命中概率" tone="accent" />
</chart>
<stat label="当前最优触达时段" value={best} />
```

</div>

---

### 3. 自定义 2D 矢量图（静态与滑杆联动 `<svg>`）

如果图里需要斜面透视、圆孔、弧线、指针或滑动窗口，可以直接在 `garden compose` 中写 `<svg viewBox="...">...</svg>`。

- **自带安全检查与暗色适配**：只要用 `var(--ink)`、`var(--paper)` 和 `color-mix(...)` 配色，同一张图会自动跟随亮/暗主题；同页多张 `<svg>` 里的 `<marker>` / `<clipPath>` ID 会自动隔离，不用担心冲突；图里的文字也会被站内搜索收录。
- **支持 Play 状态联动**：在 Play 块里，`<svg>` 的坐标属性和文字都可以直接写 `{expr}`，拖动滑杆时图形会跟着实时重绘。

下面五张是技术文章里最常见的几何示意图，全部用同一套 `<svg viewBox>` 画出来，没有新增任何专用业务标签。源码就在围栏里，可以直接复制到自己的稿件。

#### 滑动窗口

左右指针维护一段连续区间：每次右移只减左端、加右端，避免重复求和。

<div data-doc-showcase="滑动窗口示意图">

```garden compose
<intent>
滑动窗口示意图：数组 [2, 1, 5, 1, 3, 2, 4, 1]，当前窗口覆盖索引 2..4（sum = 9），下方标注 L/R 指针以及左端移出、右端纳入的 O(1) 滑动更新。
</intent>
<figure>
<stack gap={1}>
  <title size="xl">滑动窗口（Sliding Window）</title>
  <text tone="muted">左右指针维护连续区间：每次右移 O(1) 减去左端、加上新右端，避免重复求和</text>
  <svg viewBox="0 0 660 228" role="img" aria-label="滑动窗口示意图：数组 [2,1,5,1,3,2,4,1]，当前窗口 [2..4]">
    <title>滑动窗口：双指针区间更新</title>
    <defs>
      <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 1 2 L 8 5 L 1 8" fill="none" stroke="#c85a32" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      </marker>
      <marker id="arr-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 1 2 L 8 5 L 1 8" fill="none" stroke="color-mix(in srgb, var(--ink, #1c1b18) 55%, transparent)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      </marker>
      <marker id="arr-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 1 2 L 8 5 L 1 8" fill="none" stroke="#2d7a4d" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      </marker>
    </defs>

    <rect x="180" y="64" width="224" height="72" rx="12" fill="color-mix(in srgb, #c85a32 10%, var(--paper, #faf9f5))" stroke="#c85a32" stroke-width="1.8"/>
    <text x="292" y="42" text-anchor="middle" font-size="13.5" font-weight="600" fill="#c85a32">当前窗口 [L..R] · sum = 9</text>
    <line x1="292" y1="48" x2="292" y2="62" stroke="#c85a32" stroke-width="1.2" stroke-dasharray="3 2"/>

    <line x1="416" y1="40" x2="486" y2="40" stroke="#c85a32" stroke-width="1.6" stroke-dasharray="4 3" marker-end="url(#arr)"/>
    <text x="494" y="44" font-size="12.5" fill="#c85a32">右移 +1</text>

    <g fill="color-mix(in srgb, var(--ink, #1c1b18) 5%, var(--paper, #faf9f5))" stroke="color-mix(in srgb, var(--ink, #1c1b18) 20%, var(--paper, #faf9f5))" stroke-width="1.2">
      <rect x="36" y="74" width="64" height="52" rx="8"/>
      <rect x="110" y="74" width="64" height="52" rx="8"/>
    </g>
    <g fill="var(--paper, #faf9f5)" stroke="#c85a32" stroke-width="1.5">
      <rect x="188" y="74" width="64" height="52" rx="8"/>
      <rect x="260" y="74" width="64" height="52" rx="8"/>
      <rect x="332" y="74" width="64" height="52" rx="8"/>
    </g>
    <g fill="color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))" stroke="color-mix(in srgb, var(--ink, #1c1b18) 26%, var(--paper, #faf9f5))" stroke-width="1.2">
      <rect x="412" y="74" width="64" height="52" rx="8" stroke-dasharray="4 3" stroke="#2d7a4d" fill="color-mix(in srgb, #2d7a4d 10%, var(--paper, #faf9f5))"/>
      <rect x="486" y="74" width="64" height="52" rx="8"/>
      <rect x="560" y="74" width="64" height="52" rx="8"/>
    </g>

    <g text-anchor="middle" font-size="18" font-weight="600">
      <text x="68" y="106" fill="color-mix(in srgb, var(--ink, #1c1b18) 42%, transparent)">2</text>
      <text x="142" y="106" fill="color-mix(in srgb, var(--ink, #1c1b18) 42%, transparent)">1</text>
      <text x="220" y="106" fill="var(--ink, #1c1b18)">5</text>
      <text x="292" y="106" fill="var(--ink, #1c1b18)">1</text>
      <text x="364" y="106" fill="var(--ink, #1c1b18)">3</text>
      <text x="444" y="106" fill="#2d7a4d">2</text>
      <text x="518" y="106" fill="color-mix(in srgb, var(--ink, #1c1b18) 70%, transparent)">4</text>
      <text x="592" y="106" fill="color-mix(in srgb, var(--ink, #1c1b18) 70%, transparent)">1</text>
    </g>

    <g text-anchor="middle" font-size="11.5" fill="color-mix(in srgb, var(--ink, #1c1b18) 50%, transparent)">
      <text x="68" y="148">[0]</text>
      <text x="142" y="148">[1]</text>
      <text x="220" y="148">[2]</text>
      <text x="292" y="148">[3]</text>
      <text x="364" y="148">[4]</text>
      <text x="444" y="148">[5]</text>
      <text x="518" y="148">[6]</text>
      <text x="592" y="148">[7]</text>
    </g>

    <line x1="220" y1="184" x2="220" y2="156" stroke="#c85a32" stroke-width="1.8" marker-end="url(#arr)"/>
    <text x="220" y="202" text-anchor="middle" font-size="13.5" font-weight="600" fill="#c85a32">L</text>
    <path d="M 228 190 Q 256 212 284 186" fill="none" stroke="color-mix(in srgb, var(--ink, #1c1b18) 55%, transparent)" stroke-width="1.3" stroke-dasharray="3 3" marker-end="url(#arr-muted)"/>
    <text x="128" y="204" text-anchor="middle" font-size="12" fill="color-mix(in srgb, var(--ink, #1c1b18) 65%, transparent)">− a[L]（移出 5）</text>

    <line x1="364" y1="184" x2="364" y2="156" stroke="#c85a32" stroke-width="1.8" marker-end="url(#arr)"/>
    <text x="364" y="202" text-anchor="middle" font-size="13.5" font-weight="600" fill="#c85a32">R</text>
    <path d="M 374 190 Q 408 214 440 162" fill="none" stroke="#2d7a4d" stroke-width="1.5" marker-end="url(#arr-ok)"/>
    <text x="516" y="204" text-anchor="middle" font-size="12" font-weight="600" fill="#2d7a4d">+ a[R+1]（纳入 2）</text>
  </svg>
</stack>
</figure>
```

</div>

#### 内存指针布局

栈上只存 ptr / len / cap，真实字节落在堆上的连续缓冲区。适合讲 Rust `String`、切片或胖指针。

<div data-doc-showcase="Rust String 栈与堆指针布局">

```garden compose
<intent>
Rust String 内存指针布局示意图：左侧 Stack 栈帧保存 ptr、len=6、cap=8，ptr 通过弧线指针指向右侧 Heap 连续 8 字节缓冲区，前 6 字节存放 "garden"，后 2 字节为预留容量。
</intent>
<figure>
<stack gap={1}>
  <title size="xl">内存指针布局：Rust String::from("garden")</title>
  <text tone="muted">栈上只存 24 字节胖指针头（ptr / len / cap），真实 UTF-8 字节落在堆上的连续缓冲区</text>
  <svg viewBox="0 0 660 248" role="img" aria-label="Rust String 栈帧与堆内存指针布局示意图">
    <title>Stack 与 Heap 内存指针布局</title>
    <defs>
      <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 Z" fill="#c85a32"/>
      </marker>
    </defs>

    <text x="26" y="26" font-size="13.5" font-weight="600" fill="var(--ink, #1c1b18)">Stack 栈帧</text>
    <text x="116" y="26" font-size="12" fill="color-mix(in srgb, var(--ink, #1c1b18) 55%, transparent)">s: String（24 bytes）</text>
    <rect x="26" y="38" width="194" height="144" rx="10" fill="color-mix(in srgb, var(--ink, #1c1b18) 5%, var(--paper, #faf9f5))" stroke="color-mix(in srgb, var(--ink, #1c1b18) 28%, var(--paper, #faf9f5))" stroke-width="1.3"/>

    <line x1="26" y1="86" x2="220" y2="86" stroke="color-mix(in srgb, var(--ink, #1c1b18) 18%, var(--paper, #faf9f5))" stroke-width="1"/>
    <line x1="26" y1="134" x2="220" y2="134" stroke="color-mix(in srgb, var(--ink, #1c1b18) 18%, var(--paper, #faf9f5))" stroke-width="1"/>
    <line x1="92" y1="38" x2="92" y2="182" stroke="color-mix(in srgb, var(--ink, #1c1b18) 18%, var(--paper, #faf9f5))" stroke-width="1"/>

    <g font-size="13.5">
      <text x="59" y="67" text-anchor="middle" font-weight="600" fill="#c85a32">ptr</text>
      <rect x="102" y="49" width="108" height="26" rx="6" fill="color-mix(in srgb, #c85a32 14%, var(--paper, #faf9f5))" stroke="#c85a32" stroke-width="1"/>
      <text x="156" y="67" text-anchor="middle" font-size="12.5" font-weight="600" fill="#c85a32">0x7f04_1000</text>

      <text x="59" y="115" text-anchor="middle" font-weight="600" fill="var(--ink, #1c1b18)">len</text>
      <text x="156" y="115" text-anchor="middle" font-weight="600" fill="#2d7a4d">6</text>

      <text x="59" y="163" text-anchor="middle" font-weight="600" fill="var(--ink, #1c1b18)">cap</text>
      <text x="156" y="163" text-anchor="middle" font-weight="600" fill="var(--ink, #1c1b18)">8</text>
    </g>

    <text x="306" y="26" font-size="13.5" font-weight="600" fill="var(--ink, #1c1b18)">Heap 堆缓冲区</text>
    <text x="412" y="26" font-size="12" fill="color-mix(in srgb, var(--ink, #1c1b18) 55%, transparent)">起始地址 0x7f04_1000</text>

    <g fill="color-mix(in srgb, #2d7a4d 13%, var(--paper, #faf9f5))" stroke="#2d7a4d" stroke-width="1.3">
      <rect x="306" y="72" width="41" height="64"/>
      <rect x="347" y="72" width="41" height="64"/>
      <rect x="388" y="72" width="41" height="64"/>
      <rect x="429" y="72" width="41" height="64"/>
      <rect x="470" y="72" width="41" height="64"/>
      <rect x="511" y="72" width="41" height="64"/>
    </g>
    <g fill="color-mix(in srgb, var(--ink, #1c1b18) 5%, var(--paper, #faf9f5))" stroke="color-mix(in srgb, var(--ink, #1c1b18) 32%, var(--paper, #faf9f5))" stroke-width="1.2" stroke-dasharray="4 3">
      <rect x="552" y="72" width="41" height="64"/>
      <rect x="593" y="72" width="41" height="64"/>
    </g>

    <g text-anchor="middle" font-size="16" font-weight="600" fill="var(--ink, #1c1b18)">
      <text x="326.5" y="109">'g'</text>
      <text x="367.5" y="109">'a'</text>
      <text x="408.5" y="109">'r'</text>
      <text x="449.5" y="109">'d'</text>
      <text x="490.5" y="109">'e'</text>
      <text x="531.5" y="109">'n'</text>
      <text x="572.5" y="109" fill="color-mix(in srgb, var(--ink, #1c1b18) 35%, transparent)">·</text>
      <text x="613.5" y="109" fill="color-mix(in srgb, var(--ink, #1c1b18) 35%, transparent)">·</text>
    </g>

    <g text-anchor="middle" font-size="11" fill="color-mix(in srgb, var(--ink, #1c1b18) 52%, transparent)">
      <text x="326.5" y="62">+0</text>
      <text x="367.5" y="62">+1</text>
      <text x="408.5" y="62">+2</text>
      <text x="449.5" y="62">+3</text>
      <text x="490.5" y="62">+4</text>
      <text x="531.5" y="62">+5</text>
      <text x="572.5" y="62">+6</text>
      <text x="613.5" y="62">+7</text>
    </g>

    <circle cx="210" cy="62" r="3.5" fill="#c85a32"/>
    <path d="M 210 62 C 258 62, 260 104, 302 104" fill="none" stroke="#c85a32" stroke-width="1.8" marker-end="url(#arr)"/>

    <path d="M 308 148 L 308 158 L 550 158 L 550 148" fill="none" stroke="#2d7a4d" stroke-width="1.4"/>
    <text x="429" y="177" text-anchor="middle" font-size="12.5" font-weight="600" fill="#2d7a4d">len = 6（有效 UTF-8 字节）</text>

    <path d="M 554 148 L 554 158 L 632 158 L 632 148" fill="none" stroke="color-mix(in srgb, var(--ink, #1c1b18) 45%, transparent)" stroke-width="1.3" stroke-dasharray="3 2"/>
    <text x="593" y="177" text-anchor="middle" font-size="12" fill="color-mix(in srgb, var(--ink, #1c1b18) 62%, transparent)">预留 2 B</text>

    <path d="M 308 196 L 308 206 L 632 206 L 632 196" fill="none" stroke="color-mix(in srgb, var(--ink, #1c1b18) 40%, transparent)" stroke-width="1.3"/>
    <text x="470" y="226" text-anchor="middle" font-size="12.5" fill="color-mix(in srgb, var(--ink, #1c1b18) 70%, transparent)">cap = 8 bytes（超出前 push 无需重新分配）</text>
  </svg>
</stack>
</figure>
```

</div>

#### 环形缓冲区

定长数组逻辑首尾相连：head 读、tail 写，取模回绕实现 O(1) 入队出队。

<div data-doc-showcase="容量 N=8 的环形缓冲区">

```garden compose
<intent>
环形缓冲区示意图：容量 N=8 的环形槽位，索引 2..5 已占用，head=2（读指针）与 tail=6（写指针）从环外指向对应槽位，标注顺时针取模回绕规则。
</intent>
<figure>
<stack gap={1}>
  <title size="xl">环形缓冲区（Ring Buffer · N = 8）</title>
  <text tone="muted">定长数组逻辑首尾相连：读写各维护单调指针，取模回绕实现 O(1) 零搬移入队/出队</text>
  <svg viewBox="0 0 660 320" role="img" aria-label="容量为 8 的环形缓冲区示意图，head 指向 2，tail 指向 6">
    <title>环形缓冲区：head 与 tail 指针回绕</title>
    <defs>
      <marker id="arr-read" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 Z" fill="#2d7a4d"/>
      </marker>
      <marker id="arr-write" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 Z" fill="#c85a32"/>
      </marker>
      <marker id="arr-wrap" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
        <path d="M 1 2 L 8 5 L 1 8" fill="none" stroke="color-mix(in srgb, var(--ink, #1c1b18) 55%, transparent)" stroke-width="1.8" stroke-linecap="round"/>
      </marker>
    </defs>

    <path d="M 220 56 A 106 106 0 0 1 294.95 87.05 L 262.43 119.57 A 60 60 0 0 0 220 102 Z" fill="color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))" stroke="color-mix(in srgb, var(--ink, #1c1b18) 26%, var(--paper, #faf9f5))" stroke-width="1.3"/>
    <path d="M 294.95 87.05 A 106 106 0 0 1 326 162 L 280 162 A 60 60 0 0 0 262.43 119.57 Z" fill="color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))" stroke="color-mix(in srgb, var(--ink, #1c1b18) 26%, var(--paper, #faf9f5))" stroke-width="1.3"/>
    <path d="M 326 162 A 106 106 0 0 1 294.95 236.95 L 262.43 204.43 A 60 60 0 0 0 280 162 Z" fill="color-mix(in srgb, #2d7a4d 18%, var(--paper, #faf9f5))" stroke="#2d7a4d" stroke-width="1.5"/>
    <path d="M 294.95 236.95 A 106 106 0 0 1 220 268 L 220 222 A 60 60 0 0 0 262.43 204.43 Z" fill="color-mix(in srgb, #2d7a4d 14%, var(--paper, #faf9f5))" stroke="#2d7a4d" stroke-width="1.4"/>
    <path d="M 220 268 A 106 106 0 0 1 145.05 236.95 L 177.57 204.43 A 60 60 0 0 0 220 222 Z" fill="color-mix(in srgb, #2d7a4d 14%, var(--paper, #faf9f5))" stroke="#2d7a4d" stroke-width="1.4"/>
    <path d="M 145.05 236.95 A 106 106 0 0 1 114 162 L 160 162 A 60 60 0 0 0 177.57 204.43 Z" fill="color-mix(in srgb, #2d7a4d 14%, var(--paper, #faf9f5))" stroke="#2d7a4d" stroke-width="1.4"/>
    <path d="M 114 162 A 106 106 0 0 1 145.05 87.05 L 177.57 119.57 A 60 60 0 0 0 160 162 Z" fill="color-mix(in srgb, #c85a32 14%, var(--paper, #faf9f5))" stroke="#c85a32" stroke-width="1.5" stroke-dasharray="4 3"/>
    <path d="M 145.05 87.05 A 106 106 0 0 1 220 56 L 220 102 A 60 60 0 0 0 177.57 119.57 Z" fill="color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))" stroke="color-mix(in srgb, var(--ink, #1c1b18) 26%, var(--paper, #faf9f5))" stroke-width="1.3"/>

    <g text-anchor="middle" dominant-baseline="central" font-size="13.5" font-weight="600">
      <text x="251.8" y="85.3" fill="color-mix(in srgb, var(--ink, #1c1b18) 45%, transparent)">0</text>
      <text x="296.7" y="130.2" fill="color-mix(in srgb, var(--ink, #1c1b18) 45%, transparent)">1</text>
      <text x="296.7" y="193.8" fill="#2d7a4d">2 · A</text>
      <text x="251.8" y="238.7" fill="#2d7a4d">3 · B</text>
      <text x="188.2" y="238.7" fill="#2d7a4d">4 · C</text>
      <text x="143.3" y="193.8" fill="#2d7a4d">5 · D</text>
      <text x="143.3" y="130.2" fill="#c85a32">6</text>
      <text x="188.2" y="85.3" fill="color-mix(in srgb, var(--ink, #1c1b18) 45%, transparent)">7</text>
    </g>

    <text x="220" y="154" text-anchor="middle" font-size="15" font-weight="600" fill="var(--ink, #1c1b18)">4 / 8</text>
    <text x="220" y="174" text-anchor="middle" font-size="12" fill="color-mix(in srgb, var(--ink, #1c1b18) 58%, transparent)">已占槽位</text>

    <path d="M 182 40 A 128 128 0 0 1 258 40" fill="none" stroke="color-mix(in srgb, var(--ink, #1c1b18) 52%, transparent)" stroke-width="1.4" stroke-dasharray="3.5 3" marker-end="url(#arr-wrap)"/>
    <text x="220" y="22" text-anchor="middle" font-size="12" fill="color-mix(in srgb, var(--ink, #1c1b18) 65%, transparent)">顺时针回绕：(i + 1) % 8</text>

    <line x1="366" y1="214" x2="324" y2="200" stroke="#2d7a4d" stroke-width="1.8" marker-end="url(#arr-read)"/>
    <text x="374" y="218" font-size="13.5" font-weight="600" fill="#2d7a4d">head = 2（下次读取）</text>

    <line x1="72" y1="108" x2="116" y2="122" stroke="#c85a32" stroke-width="1.8" marker-end="url(#arr-write)"/>
    <text x="16" y="96" font-size="13.5" font-weight="600" fill="#c85a32">tail = 6</text>
    <text x="16" y="114" font-size="12" fill="#c85a32">下次写入</text>

    <rect x="424" y="56" width="218" height="122" rx="10" fill="color-mix(in srgb, var(--ink, #1c1b18) 4%, var(--paper, #faf9f5))" stroke="color-mix(in srgb, var(--ink, #1c1b18) 18%, var(--paper, #faf9f5))" stroke-width="1.2"/>
    <text x="442" y="82" font-size="13.5" font-weight="600" fill="var(--ink, #1c1b18)">核心不变量</text>
    <rect x="442" y="96" width="12" height="12" rx="3" fill="color-mix(in srgb, #2d7a4d 18%, var(--paper, #faf9f5))" stroke="#2d7a4d"/>
    <text x="462" y="106" font-size="12.5" fill="var(--ink, #1c1b18)">待消费数据 [head..tail)</text>
    <rect x="442" y="120" width="12" height="12" rx="3" fill="color-mix(in srgb, #c85a32 14%, var(--paper, #faf9f5))" stroke="#c85a32" stroke-dasharray="3 2"/>
    <text x="462" y="130" font-size="12.5" fill="var(--ink, #1c1b18)">下一次写入槽位（tail）</text>
    <text x="442" y="158" font-size="12" fill="color-mix(in srgb, var(--ink, #1c1b18) 65%, transparent)">空：head == tail · 满：留 1 哨兵格</text>
  </svg>
</stack>
</figure>
```

</div>

#### 状态机弧线

三态节点之间用弯曲弧线标流转条件，适合熔断器、握手协议或生命周期。

<div data-doc-showcase="熔断器三态状态机">

```garden compose
<intent>
熔断器三态状态机示意图：Closed（含自环弧线）、Open、Half-Open 三个圆角状态节点，通过带箭头的平滑弧线标明熔断触发、冷却探测、恢复关闭和探针失败重开四条流转条件。
</intent>
<figure>
<stack gap={1}>
  <title size="xl">状态机弧线：服务熔断器（Circuit Breaker）</title>
  <text tone="muted">三态之间通过带条件的弯曲弧线流转，避免故障下游把整条调用链拖垮</text>
  <svg viewBox="0 0 660 296" role="img" aria-label="熔断器三态状态机：Closed、Open、Half-Open 及转换弧线">
    <title>熔断器三态状态机</title>
    <defs>
      <marker id="arr-dark" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 Z" fill="color-mix(in srgb, var(--ink, #1c1b18) 72%, transparent)"/>
      </marker>
      <marker id="arr-warn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 Z" fill="#c85a32"/>
      </marker>
      <marker id="arr-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 Z" fill="#2d7a4d"/>
      </marker>
    </defs>

    <path d="M 86 90 C 66 36, 154 36, 134 90" fill="none" stroke="#2d7a4d" stroke-width="1.6" marker-end="url(#arr-ok)"/>
    <text x="110" y="34" text-anchor="middle" font-size="12" fill="#2d7a4d">请求成功 / 失败率 &lt; 阈值</text>

    <path d="M 186 106 Q 330 42 474 106" fill="none" stroke="#c85a32" stroke-width="1.8" marker-end="url(#arr-warn)"/>
    <text x="330" y="66" text-anchor="middle" font-size="13" font-weight="600" fill="#c85a32">错误率超阈值（触发熔断）</text>

    <path d="M 556 156 Q 528 232 412 244" fill="none" stroke="color-mix(in srgb, var(--ink, #1c1b18) 72%, transparent)" stroke-width="1.7" marker-end="url(#arr-dark)"/>
    <text x="562" y="248" text-anchor="middle" font-size="12.5" fill="color-mix(in srgb, var(--ink, #1c1b18) 78%, transparent)">冷却计时结束</text>
    <text x="562" y="266" text-anchor="middle" font-size="11.5" fill="color-mix(in srgb, var(--ink, #1c1b18) 56%, transparent)">（放行少量探针）</text>

    <path d="M 398 214 Q 442 178 482 146" fill="none" stroke="#c85a32" stroke-width="1.6" stroke-dasharray="4.5 3.5" marker-end="url(#arr-warn)"/>
    <text x="412" y="168" text-anchor="middle" font-size="12" font-weight="600" fill="#c85a32">探针失败</text>

    <path d="M 248 244 Q 132 232 104 156" fill="none" stroke="#2d7a4d" stroke-width="1.8" marker-end="url(#arr-ok)"/>
    <text x="98" y="248" text-anchor="middle" font-size="12.5" font-weight="600" fill="#2d7a4d">探针连续成功</text>
    <text x="98" y="266" text-anchor="middle" font-size="11.5" fill="color-mix(in srgb, var(--ink, #1c1b18) 56%, transparent)">（重置计数恢复）</text>

    <rect x="34" y="92" width="152" height="62" rx="14" fill="color-mix(in srgb, #2d7a4d 14%, var(--paper, #faf9f5))" stroke="#2d7a4d" stroke-width="1.8"/>
    <text x="110" y="118" text-anchor="middle" font-size="15.5" font-weight="600" fill="var(--ink, #1c1b18)">Closed</text>
    <text x="110" y="138" text-anchor="middle" font-size="12" fill="color-mix(in srgb, var(--ink, #1c1b18) 65%, transparent)">正常放行请求</text>

    <rect x="474" y="92" width="152" height="62" rx="14" fill="color-mix(in srgb, #c85a32 14%, var(--paper, #faf9f5))" stroke="#c85a32" stroke-width="1.8"/>
    <text x="550" y="118" text-anchor="middle" font-size="15.5" font-weight="600" fill="var(--ink, #1c1b18)">Open</text>
    <text x="550" y="138" text-anchor="middle" font-size="12" fill="color-mix(in srgb, var(--ink, #1c1b18) 65%, transparent)">立即快速失败</text>

    <rect x="252" y="214" width="156" height="62" rx="14" fill="color-mix(in srgb, #3b6ea8 14%, var(--paper, #faf9f5))" stroke="#3b6ea8" stroke-width="1.8"/>
    <text x="330" y="240" text-anchor="middle" font-size="15.5" font-weight="600" fill="var(--ink, #1c1b18)">Half-Open</text>
    <text x="330" y="260" text-anchor="middle" font-size="12" fill="color-mix(in srgb, var(--ink, #1c1b18) 65%, transparent)">小流量试探恢复</text>
  </svg>
</stack>
</figure>
```

</div>

#### 纵轴时间轨

主干纵轨串联门禁，中间可以分叉并行再汇合，尾部保留独立回滚出口。

<div data-doc-showcase="代码变更生命周期纵轴时间轨">

```garden compose
<intent>
编辑级纵轴时间轨：展示一次代码变更从提交 PR、并行执行自动化 CI 与 AI 审查并汇合、人工审批合入队列、灰度放量到异常快速回滚旁路的全生命周期。
</intent>
<figure>
<stack gap={1}>
  <title size="xl">纵轴时间轨：一次代码变更的生命周期</title>
  <text tone="muted">主干纵轨串联关键门禁，自动化 CI 与 AI 审查并行分叉后汇合，尾部保留独立回滚出口</text>
  <svg viewBox="0 0 660 374" role="img" aria-label="代码变更生命周期纵轴时间轨，包含并行检查分支与回滚出口">
    <title>一次代码变更的生命周期纵轴时间轨</title>
    <defs>
      <marker id="arr-exit" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto">
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 Z" fill="#c85a32"/>
      </marker>
    </defs>

    <line x1="120" y1="36" x2="120" y2="294" stroke="color-mix(in srgb, var(--ink, #1c1b18) 32%, var(--paper, #faf9f5))" stroke-width="2.2"/>

    <path d="M 120 68 C 120 90, 166 86, 166 108 L 166 144 C 166 166, 120 162, 120 184" fill="none" stroke="#3b6ea8" stroke-width="2"/>

    <path d="M 120 294 C 120 326, 162 342, 206 342" fill="none" stroke="#c85a32" stroke-width="1.8" stroke-dasharray="4.5 3.5" marker-end="url(#arr-exit)"/>

    <g text-anchor="end" font-size="12.5" fill="color-mix(in srgb, var(--ink, #1c1b18) 54%, transparent)">
      <text x="98" y="40">t = 0s</text>
      <text x="98" y="130">+15s</text>
      <text x="98" y="220">+2m</text>
      <text x="98" y="298">+5m</text>
      <text x="98" y="346" fill="#c85a32">&lt; 30s</text>
    </g>

    <circle cx="120" cy="36" r="6.5" fill="var(--ink, #1c1b18)" stroke="var(--paper, #faf9f5)" stroke-width="2.5"/>
    <text x="218" y="34" font-size="15" font-weight="600" fill="var(--ink, #1c1b18)">提交 Pull Request</text>
    <text x="218" y="54" font-size="13" fill="color-mix(in srgb, var(--ink, #1c1b18) 62%, transparent)">触发基础格式校验并分叉出并行检查轨</text>

    <circle cx="120" cy="126" r="6" fill="#2d7a4d" stroke="var(--paper, #faf9f5)" stroke-width="2.5"/>
    <circle cx="166" cy="126" r="6" fill="#3b6ea8" stroke="var(--paper, #faf9f5)" stroke-width="2.5"/>
    <line x1="174" y1="126" x2="210" y2="126" stroke="color-mix(in srgb, var(--ink, #1c1b18) 18%, transparent)" stroke-width="1" stroke-dasharray="2 2"/>

    <rect x="216" y="96" width="194" height="60" rx="9" fill="color-mix(in srgb, #2d7a4d 10%, var(--paper, #faf9f5))" stroke="#2d7a4d" stroke-width="1.2"/>
    <text x="230" y="120" font-size="14" font-weight="600" fill="var(--ink, #1c1b18)">Required CI</text>
    <text x="230" y="140" font-size="12" fill="color-mix(in srgb, var(--ink, #1c1b18) 65%, transparent)">单测 · 类型检查 · 静态构建</text>

    <rect x="424" y="96" width="208" height="60" rx="9" fill="color-mix(in srgb, #3b6ea8 10%, var(--paper, #faf9f5))" stroke="#3b6ea8" stroke-width="1.2"/>
    <text x="438" y="120" font-size="14" font-weight="600" fill="var(--ink, #1c1b18)">AI Review（并行）</text>
    <text x="438" y="140" font-size="12" fill="color-mix(in srgb, var(--ink, #1c1b18) 65%, transparent)">并发竞态 · 安全边界 · 回归检查</text>

    <circle cx="120" cy="184" r="3.5" fill="color-mix(in srgb, var(--ink, #1c1b18) 55%, transparent)"/>

    <circle cx="120" cy="216" r="6.5" fill="var(--ink, #1c1b18)" stroke="var(--paper, #faf9f5)" stroke-width="2.5"/>
    <text x="218" y="214" font-size="15" font-weight="600" fill="var(--ink, #1c1b18)">人工审批与合并队列</text>
    <text x="218" y="234" font-size="13" fill="color-mix(in srgb, var(--ink, #1c1b18) 62%, transparent)">两路检查全部绿灯后进入串行合并队列，保证主干始终可构建</text>

    <circle cx="120" cy="294" r="6.5" fill="#2d7a4d" stroke="var(--paper, #faf9f5)" stroke-width="2.5"/>
    <text x="218" y="292" font-size="15" font-weight="600" fill="var(--ink, #1c1b18)">灰度放量（10% → 100%）</text>
    <text x="218" y="312" font-size="13" fill="color-mix(in srgb, var(--ink, #1c1b18) 62%, transparent)">按 5xx 与 P99 指标门禁自动分批扩大流量</text>

    <text x="218" y="346" font-size="14" font-weight="600" fill="#c85a32">异常触发快速回滚</text>
    <text x="348" y="346" font-size="12.5" fill="color-mix(in srgb, var(--ink, #1c1b18) 62%, transparent)">切回上一绿色构建，止损优先于修补</text>
  </svg>
</stack>
</figure>
```

</div>

#### 滑杆联动

拖动滑杆时，同一套 `<svg>` 会跟着变。下面这张定长滑动窗口（k = 3）的左边界由滑杆驱动：

<div data-doc-showcase="Play 滑杆联动矢量图（拖动滑杆观察窗口框移动）">

```garden compose #doc-reactive-svg-live
caption: Play 响应式 <svg>：拖动左边界 L，观察定长滑动窗口（k = 3）与窗口和同步变化。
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
  <svg viewBox="0 0 660 150">
    <g font-family="ui-monospace, SFMono-Regular, monospace" font-size="14" font-weight="600" text-anchor="middle" dominant-baseline="central">
      <rect x="78" y="28" width="80" height="46" rx="7" fill="color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))" stroke="var(--rule, #d8d3c8)" stroke-width="1.2"/>
      <text x="118" y="51" fill="var(--ink, #1c1b18)">2</text>
      <rect x="162" y="28" width="80" height="46" rx="7" fill="color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))" stroke="var(--rule, #d8d3c8)" stroke-width="1.2"/>
      <text x="202" y="51" fill="var(--ink, #1c1b18)">5</text>
      <rect x="246" y="28" width="80" height="46" rx="7" fill="color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))" stroke="var(--rule, #d8d3c8)" stroke-width="1.2"/>
      <text x="286" y="51" fill="var(--ink, #1c1b18)">1</text>
      <rect x="330" y="28" width="80" height="46" rx="7" fill="color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))" stroke="var(--rule, #d8d3c8)" stroke-width="1.2"/>
      <text x="370" y="51" fill="var(--ink, #1c1b18)">8</text>
      <rect x="414" y="28" width="80" height="46" rx="7" fill="color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))" stroke="var(--rule, #d8d3c8)" stroke-width="1.2"/>
      <text x="454" y="51" fill="var(--ink, #1c1b18)">3</text>
      <rect x="498" y="28" width="80" height="46" rx="7" fill="color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))" stroke="var(--rule, #d8d3c8)" stroke-width="1.2"/>
      <text x="538" y="51" fill="var(--ink, #1c1b18)">4</text>
    </g>
    <rect x={winX} y="21" width="260" height="60" rx="10" fill="color-mix(in srgb, #c85a32 13%, transparent)" stroke="#c85a32" stroke-width="2.2"/>
    <text x={ptrL} y="102" font-size="12" font-weight="600" fill="#c85a32" text-anchor="middle">L = {left}</text>
    <text x={ptrR} y="102" font-size="12" font-weight="600" fill="#c85a32" text-anchor="middle">R = {left + 2}</text>
    <text x="330" y="132" font-size="13" font-weight="600" fill="var(--ink, #1c1b18)" text-anchor="middle">当前窗口区间 [{left}, {left + 2}] · 窗口和 = {winSum}</text>
  </svg>
</stack>
```

</div>

---

### 4. 一等交互画布（`<sandbox>`）

遇到需要自定义 DOM 交互、跨卡片动态连线、实时 JSON / 事件面板或循环动画的演示时，在同一个 `garden compose` 围栏里使用多行 `<sandbox>`。它运行在隔离的离线 `<iframe>` 中（支持视口懒加载、`preset="editorial"` 共享纸面样式基座与 `<fallback>` 搜索/分发摘要，兼容旧单行属性）：

````markdown
```garden compose #doc-sandbox-wave
caption: 点击按钮切换采样点数，观察正弦波的离散逼近过程。
frame: none
---
<sandbox title="正弦波离散采样画布" preset="editorial">
  <template>
    <div class="panel sec">
      <div class="row" style="margin-bottom:8px">
        <span class="title">离散采样阶数</span>
        <div class="seg">
          <button id="b8" class="on">8 点</button>
          <button id="b24">24 点</button>
          <button id="b64">64 点</button>
        </div>
      </div>
      <svg id="svg" viewBox="0 0 560 92" style="width:100%;height:92px;display:block"></svg>
    </div>
  </template>
  <script>
    const svg = document.getElementById("svg");
    function draw(n) {
      let d = "", dots = "";
      for (let i = 0; i <= n; i++) {
        const x = 16 + (528 * i) / n;
        const y = 46 - Math.sin((i / n) * Math.PI * 2) * 34;
        d += (i === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1);
        dots += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="2.6" fill="currentColor"/>';
      }
      svg.innerHTML = '<line x1="16" y1="46" x2="544" y2="46" stroke="rgba(127,127,127,.3)" stroke-dasharray="4 4"/><path d="' + d + '" fill="none" stroke="var(--teal)" stroke-width="2"/>' + dots;
    }
    [8, 24, 64].forEach((n) => {
      const btn = document.getElementById("b" + n);
      btn.onclick = () => {
        document.querySelectorAll(".seg button").forEach((b) => b.classList.remove("on"));
        btn.classList.add("on");
        draw(n);
      };
    });
    draw(8);
  </script>
  <fallback>切换 8 点 / 24 点 / 64 点离散采样阶数，观察正弦波折线逼近曲线的过程。</fallback>
</sandbox>
```
````

<div data-doc-showcase="离线 Sandbox 画布（点击切换采样点数）">

```garden compose #doc-sandbox-wave-live
caption: 点击按钮切换采样点数，观察正弦波的离散逼近过程。
frame: none
---
<sandbox title="正弦波离散采样画布" preset="editorial">
  <template>
    <div class="panel sec">
      <div class="row" style="margin-bottom:8px">
        <span class="title">离散采样阶数</span>
        <div class="seg">
          <button id="b8" class="on">8 点</button>
          <button id="b24">24 点</button>
          <button id="b64">64 点</button>
        </div>
      </div>
      <svg id="svg" viewBox="0 0 560 92" style="width:100%;height:92px;display:block"></svg>
    </div>
  </template>
  <script>
    const svg = document.getElementById("svg");
    function draw(n) {
      let d = "", dots = "";
      for (let i = 0; i <= n; i++) {
        const x = 16 + (528 * i) / n;
        const y = 46 - Math.sin((i / n) * Math.PI * 2) * 34;
        d += (i === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1);
        dots += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="2.6" fill="currentColor"/>';
      }
      svg.innerHTML = '<line x1="16" y1="46" x2="544" y2="46" stroke="rgba(127,127,127,.3)" stroke-dasharray="4 4"/><path d="' + d + '" fill="none" stroke="var(--teal)" stroke-width="2"/>' + dots;
    }
    [8, 24, 64].forEach((n) => {
      const btn = document.getElementById("b" + n);
      btn.onclick = () => {
        document.querySelectorAll(".seg button").forEach((b) => b.classList.remove("on"));
        btn.classList.add("on");
        draw(n);
      };
    });
    draw(8);
  </script>
  <fallback>切换 8 点 / 24 点 / 64 点离散采样阶数，观察正弦波折线逼近曲线的过程。</fallback>
</sandbox>
```

</div>

---

### 5. 完整实景合集

想一次浏览更大规模、贴近真实长文写作的完整示例，可以直接进入侧边栏「智能 UI」下的两篇专题示范页（全部为纯 `garden compose` 真实渲染，支持点击交互、暗色模式与窄屏适配）：

- **[OpenAI Intelligent UI 全部 14 组示例](/garden/components/showcase-openai-iui/)**：完整实现 OpenAI 官方《How we built Intelligent UI in ChatGPT》中的 14 组静态与交互组件（星轨曝光、5K `duration` 折线图与双圈选中、草稿 Diff、贝果配方换算、跨时区清醒交集、三对二节拍器、定性圆点矩阵、天气双栏对照、Bake Sale、手表尺寸与清爽横线表、海岸日落罗盘 `<slider ticks>`、流式时间轴、响应渲染架构栈 `<sandbox preset="editorial">`、沙箱边界与 Daybreak 红队）。
- **[上下文工程 11 组交互实例](/garden/components/showcase-context-engineering/)**：围绕 Agent Context Engineering 实战议题编写的 11 组多行 `<sandbox preset="editorial">` 交互信息卡（指代歧义动态箭头、对比清单同步、购买对象记忆筛选、搜索约束复核、按任务加载指令、购物车幂等重试、知识库检索重排、三路子 Agent 证据汇合、商品引用 Payload 预览、可编辑条件卡与 Event List 合并还原、买家记忆作用域隔离）。

下面先在当前页放两组速览（清爽横线表与 `duration` 双圈折线图）：

<div data-doc-showcase="静态清爽横线规格表（默认 variant=clean）">

```garden compose
<figure frame="none">
  <card padding={4} radius="lg" border="subtle">
    <stack gap={2}>
      <title size="lg">手表关键尺寸与佩戴参考</title>
      <text size="sm" tone="muted">默认清爽横线表，右对齐数值范围列，适合规格对照与参数速查。</text>
      <table variant="clean">
        <thead>
          <tr><th>测量维度</th><th>测量方式</th><th align="end">常见范围</th></tr>
        </thead>
        <tbody>
          <tr><td>**表径（Case diameter）**</td><td>横跨表壳直径，不含表冠</td><td align="end">36–44 mm</td></tr>
          <tr><td>**上下表耳距（Lug-to-lug）**</td><td>上表耳顶端到下表耳底端距离</td><td align="end">42–52 mm</td></tr>
          <tr><td>**表壳厚度（Case thickness）**</td><td>表底盖至表镜最高点</td><td align="end">8–15 mm</td></tr>
          <tr><td>**表耳宽度（Lug width）**</td><td>表带连接位内侧间距</td><td align="end">18–22 mm</td></tr>
        </tbody>
      </table>
    </stack>
  </card>
</figure>
```

</div>

<div data-doc-showcase="5K 跑步成绩折线图（点击下方 1–8 切换选中记录）">

```garden compose #doc-five-ks-live
caption: 切换任意一次 5K（1–8），原生 Chart 按 duration（mm:ss）格式绘制并用 selected 双圈高亮当前节点。
frame: none
---
{@body
  const [run, setRun] = DIL.useState(8);
  const runs = [
    { r: 1, s: 1690, diff: "基线成绩" },
    { r: 2, s: 1645, diff: "快 0:45" },
    { r: 3, s: 1665, diff: "快 0:25" },
    { r: 4, s: 1605, diff: "快 1:25" },
    { r: 5, s: 1612, diff: "快 1:18" },
    { r: 6, s: 1572, diff: "快 1:58" },
    { r: 7, s: 1560, diff: "快 2:10" },
    { r: 8, s: 1540, diff: "快 2:30" },
  ];
  const cur = runs.find(item => item.r == run);
}
<stack gap={2}>
  <caption align="start">最近 8 次 5K 从 28:10 提升至 25:40。</caption>
  <chart data={runs} x={r} selected={run} yFormat="duration" yMin={1500} yMax={1720} height={180}>
    <line y={s} label="5K 用时" tone="new" format="duration" />
  </chart>
  <columns gap={3} min={180}>
    <stat label="当前选中" value={"第 " + run + " 次 · " + duration(cur.s)} size="sm" />
    <stat label="对比首次" value={cur.diff} tone="new" size="sm" />
  </columns>
  <choice bind="run" style="segmented" options={[1, 2, 3, 4, 5, 6, 7, 8]} />
</stack>
```

</div>

---

## 二、21 种常用图示速查

在 Typora 或 VS Code / Cursor 里输入 `/garden` 可以直接选这 **21 项**（20 种常用结构 + 1 项「其他」自由组合）。点进任意一项都能看到填写草稿、编译源码、桌面/手机效果与演练场，也可以先看总览页 **[常用图示全览](/garden/components/diagrams/)**：

| 分类 | 图示名称 | 适用场景 |
| :--- | :--- | :--- |
| **空间结构与层次** | **[关联图](/garden/components/diagrams/columns-join/)** | 两边概念如何通过中间层解耦连接 |
| **空间结构与层次** | **[发散图](/garden/components/diagrams/fan-out/)** | 请求先到统一入口，再同时分发到多处下游 |
| **空间结构与层次** | **[分层图](/garden/components/diagrams/layers/)** | 自上而下的系统分层，突出核心关注层 |
| **空间结构与层次** | **[并列图](/garden/components/diagrams/facets/)** | 同一件事的几个平行切面，没有先后顺序 |
| **空间结构与层次** | **[上下对照图](/garden/components/diagrams/two-row/)** | 上方常规流程与下方重点新流程分行对照 |
| **列表、顺序与对比** | **[图文列表](/garden/components/diagrams/icon-rail/)** | 带图标、标题和分段说明的独立要点 |
| **列表、顺序与对比** | **[流程图](/garden/components/diagrams/sequence/)** | 按先后顺序推进的单向阶段 |
| **列表、顺序与对比** | **[分步图](/garden/components/diagrams/steps/)** | 可点击展开每一步细节的步骤卡片 |
| **列表、顺序与对比** | **[对比图](/garden/components/diagrams/compare/)** | 两三种方案在同一条件下的取舍对照 |
| **时间、消息与分组** | **[时间线图](/garden/components/diagrams/timeline/)** | 按日期或阶段纵向排列关键事件 |
| **时间、消息与分组** | **[时序图](/garden/components/diagrams/lanes/)** | 多角色之间的请求与响应往返顺序 |
| **时间、消息与分组** | **[选项卡](/garden/components/diagrams/tabs/)** | 几组互相独立的配置或平台说明，按需切换 |
| **数据与参数交互** | **[数据图](/garden/components/diagrams/chart/)** | 把已有数值画成柱状、折线或环形占比图 |
| **数据与参数交互** | **[参数调节图](/garden/components/diagrams/tunable/)** | 拖动滑杆，实时观察指标与图表变化 |
| **数据与参数交互** | **[换算图](/garden/components/diagrams/converter/)** | 调整一个输入规模，同步换算整张配比表 |
| **代码、状态与清单** | **[代码走查](/garden/components/diagrams/code-walkthrough/)** | 步进高亮当前执行行与此刻变量值 |
| **代码、状态与清单** | **[逐步演示](/garden/components/diagrams/stepper/)** | 停在任意一步观察缓存或队列状态演变 |
| **代码、状态与清单** | **[路径标注图](/garden/components/diagrams/trace/)** | 沿着状态机或握手过程标出各方当前状态 |
| **代码、状态与清单** | **[步骤清单](/garden/components/diagrams/plan/)** | 供读者边做边打勾核对进度的检查表 |
| **代码、状态与清单** | **[格子图](/garden/components/diagrams/inspect-grid/)** | 在数组、数据块或窗口格子里标出重点格 |
| **自由组合** | **[其他](/garden/components/diagrams/other/)** | 模板都不合适时，混排 Markdown、HTML、SVG 与布局标签 |

---

## 三、在线演练场

在下面切一个预设，随便改文案、色调（`accent` / `tip` / `muted`）、`{@body}` 公式或 `<svg>` 坐标，点「更新渲染」就能看效果。右侧可以切换 740px 桌面列和 375px 手机视口：

```doc-playground
{
  "title": "智能 UI (garden compose) 实时演练场",
  "description": "改静态布局、Play 公式或响应式 SVG 代码，点「更新渲染」并切换 Web 端 / 移动端测试。",
  "presets": [
    {
      "id": "play-calc",
      "label": "Play 参数交互",
      "code": "```garden compose #pg-lock-compare\ncaption: 拖动并发读者数量，对比互斥锁 (Mutex) 与读写锁 (RwLock) 的总耗时。\n---\n{@body\n  const [readers, setReaders] = DIL.useState(4);\n  const mutexMs = (readers + 1) * 10;\n  const rwMs = 20;\n}\n\n<slider bind=\"readers\" label=\"同时到达的读请求\" min={1} max={10} unit=\"个\" />\n<columns>\n  <card title=\"Mutex（串行排队）\">读写逐个执行，总耗时 **{mutexMs} ms**。</card>\n  <card title=\"RwLock（读并发）\" tone=\"accent\">{readers} 个读者并行读取后再写，总耗时恒为 **{rwMs} ms**。</card>\n</columns>\n```"
    },
    {
      "id": "reactive-svg",
      "label": "响应式 SVG（滑动窗口）",
      "code": "```garden compose #pg-sliding-svg\ncaption: 拖动左边界 L，观察定长滑动窗口（k = 3）实时移动。\nframe: none\n---\n{@body\n  const [left, setLeft] = DIL.useState(1);\n  const winX = 72 + left * 84;\n  const ptrL = 118 + left * 84;\n  const ptrR = ptrL + 168;\n  const winSum = left === 0 ? 8 : (left === 1 ? 14 : (left === 2 ? 12 : 15));\n}\n<stack gap={2}>\n  <slider label=\"窗口左边界 L\" value={left} onChange={setLeft} min={0} max={3} step={1} />\n  <svg viewBox=\"0 0 660 150\">\n    <g font-family=\"ui-monospace, monospace\" font-size=\"14\" font-weight=\"600\" text-anchor=\"middle\" dominant-baseline=\"central\">\n      <rect x=\"78\" y=\"28\" width=\"80\" height=\"46\" rx=\"7\" fill=\"color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))\" stroke=\"var(--rule, #d8d3c8)\"/>\n      <text x=\"118\" y=\"51\" fill=\"var(--ink, #1c1b18)\">2</text>\n      <rect x=\"162\" y=\"28\" width=\"80\" height=\"46\" rx=\"7\" fill=\"color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))\" stroke=\"var(--rule, #d8d3c8)\"/>\n      <text x=\"202\" y=\"51\" fill=\"var(--ink, #1c1b18)\">5</text>\n      <rect x=\"246\" y=\"28\" width=\"80\" height=\"46\" rx=\"7\" fill=\"color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))\" stroke=\"var(--rule, #d8d3c8)\"/>\n      <text x=\"286\" y=\"51\" fill=\"var(--ink, #1c1b18)\">1</text>\n      <rect x=\"330\" y=\"28\" width=\"80\" height=\"46\" rx=\"7\" fill=\"color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))\" stroke=\"var(--rule, #d8d3c8)\"/>\n      <text x=\"370\" y=\"51\" fill=\"var(--ink, #1c1b18)\">8</text>\n      <rect x=\"414\" y=\"28\" width=\"80\" height=\"46\" rx=\"7\" fill=\"color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))\" stroke=\"var(--rule, #d8d3c8)\"/>\n      <text x=\"454\" y=\"51\" fill=\"var(--ink, #1c1b18)\">3</text>\n      <rect x=\"498\" y=\"28\" width=\"80\" height=\"46\" rx=\"7\" fill=\"color-mix(in srgb, var(--ink, #1c1b18) 6%, var(--paper, #faf9f5))\" stroke=\"var(--rule, #d8d3c8)\"/>\n      <text x=\"538\" y=\"51\" fill=\"var(--ink, #1c1b18)\">4</text>\n    </g>\n    <rect x={winX} y=\"21\" width=\"260\" height=\"60\" rx=\"10\" fill=\"color-mix(in srgb, #c85a32 13%, transparent)\" stroke=\"#c85a32\" stroke-width=\"2.2\"/>\n    <text x={ptrL} y=\"102\" font-size=\"12\" font-weight=\"600\" fill=\"#c85a32\" text-anchor=\"middle\">L = {left}</text>\n    <text x={ptrR} y=\"102\" font-size=\"12\" font-weight=\"600\" fill=\"#c85a32\" text-anchor=\"middle\">R = {left + 2}</text>\n    <text x=\"330\" y=\"132\" font-size=\"13\" font-weight=\"600\" fill=\"var(--ink, #1c1b18)\" text-anchor=\"middle\">区间 [{left}, {left + 2}] · 窗口和 = {winSum}</text>\n  </svg>\n</stack>\n```"
    },
    {
      "id": "static-arch",
      "label": "静态架构关联图",
      "code": "```garden compose\n<row align=\"center\">\n  <stack align=\"center\">\n    <title>写入端</title>\n    <text>Markdown 稿件</text>\n    <text>附件目录资源</text>\n  </stack>\n  <band tone=\"accent\" align=\"center\">\n    <title>garden sync</title>\n    <text>语法预检与资源内联</text>\n  </band>\n  <stack align=\"center\">\n    <title>静态产物</title>\n    <text>HTML + 双层搜索索引</text>\n    <text>RSS + Sitemap</text>\n  </stack>\n</row>\n<join>构建期一次性静态编译，线上零数据库依赖</join>\n```"
    },
    {
      "id": "step-grid",
      "label": "步进状态格子",
      "code": "```garden compose #pg-ecb-cbc\ncaption: 切换加密分组模式，观察相同明文块 A 是否产生重复密文块。\n---\n{@body const [mode, setMode] = DIL.useState(\"ecb\")}\n\n<choice bind=\"mode\" label=\"分组模式\" options={[{ value: \"ecb\", label: \"ECB 电码本\" }, { value: \"cbc\", label: \"CBC 密码分组链接\" }]} />\n<grid cols={[\"块 1\", \"块 2\", \"块 3\", \"块 4\"]} legend={{ same: \"密文块重复（泄露纹理特征）\" }}>\n  <row label=\"明文输入\" cells={[\"A\", \"B\", \"A\", \"A\"]} />\n  <row label=\"密文输出\" cells={mode == \"ecb\" ? [\"X9\", \"K2\", \"X9\", \"X9\"] : [\"P4\", \"Q8\", \"R1\", \"S7\"]}\n       tones={mode == \"ecb\" ? [\"same\", \"plain\", \"same\", \"same\"] : \"plain\"} />\n</grid>\n```"
    },
    {
      "id": "vector-svg",
      "label": "静态 SVG 矢量图",
      "code": "```garden compose\n<stack gap={1}>\n  <title>纵深防御（SVG 矢量岛）</title>\n  <text tone=\"muted\" size=\"sm\">修改坐标、颜色或文案后点击「更新渲染」</text>\n  <svg viewBox=\"0 0 560 190\" role=\"img\" aria-label=\"两层纵深防御示意图\">\n    <polygon points=\"60,36 320,36 286,62 26,62\" fill=\"color-mix(in srgb, var(--ink, #1c1b18) 11%, var(--paper, #faf9f5))\" stroke=\"color-mix(in srgb, var(--ink, #1c1b18) 28%, var(--paper, #faf9f5))\"/>\n    <ellipse cx=\"174\" cy=\"49\" rx=\"14\" ry=\"4.5\" fill=\"var(--paper, #faf9f5)\" stroke=\"color-mix(in srgb, var(--ink, #1c1b18) 28%, var(--paper, #faf9f5))\"/>\n    <text x=\"344\" y=\"54\" font-size=\"14\" fill=\"var(--ink, #1c1b18)\">自动化检查</text>\n    <polygon points=\"60,96 320,96 286,122 26,122\" fill=\"color-mix(in srgb, var(--ink, #1c1b18) 11%, var(--paper, #faf9f5))\" stroke=\"color-mix(in srgb, var(--ink, #1c1b18) 28%, var(--paper, #faf9f5))\"/>\n    <ellipse cx=\"174\" cy=\"109\" rx=\"14\" ry=\"4.5\" fill=\"var(--paper, #faf9f5)\" stroke=\"color-mix(in srgb, var(--ink, #1c1b18) 28%, var(--paper, #faf9f5))\"/>\n    <text x=\"344\" y=\"114\" font-size=\"14\" fill=\"var(--ink, #1c1b18)\">人工与安全评审</text>\n    <line x1=\"174\" y1=\"14\" x2=\"174\" y2=\"162\" stroke=\"#c85a32\" stroke-width=\"1.5\" stroke-dasharray=\"4 3\"/>\n    <path d=\"M 130 156 Q 174 178 218 156\" fill=\"none\" stroke=\"#c85a32\" stroke-width=\"1.5\"/>\n    <circle cx=\"174\" cy=\"168\" r=\"5\" fill=\"#c85a32\" stroke=\"var(--paper, #faf9f5)\" stroke-width=\"2\"/>\n    <text x=\"344\" y=\"172\" font-size=\"14\" font-weight=\"600\" fill=\"#c85a32\">快速回滚</text>\n  </svg>\n</stack>\n```"
    }
  ]
}
```
