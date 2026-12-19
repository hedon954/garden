---
title: "示例合集：OpenAI Intelligent UI 14 组"
navTitle: "OpenAI 14 例"
description: "用 Garden Compose 完整实现 OpenAI《How we built Intelligent UI in ChatGPT》中的全部 14 组静态与交互示例，涵盖 Play 滑杆、duration 折线图、响应式 SVG、清爽表与多行 Sandbox。"
section: diagrams
order: 37
---

本页收录 [How we built Intelligent UI in ChatGPT](https://openai.com/index/how-we-built-intelligent-ui/) 一文中的全部 **14 组视觉与交互示例**的纯 `garden compose` 实现。你可以直接点击、拖动或切换站点暗色模式体验每种原语的边界；返回总述见 **[智能 UI](/garden/components/intelligent-ui/)**，另一套完整实例见 **[上下文工程 11 组交互实例](/garden/components/showcase-context-engineering/)**。

---

## 1. 星轨曝光时间（Play `<slider>` + 响应式 `<svg>`）

拖动曝光时间滑杆，星轨绕天极（Celestial pole）实时拉长。

```garden compose #doc-oai-star-trails
caption: 拖动曝光时间滑杆，星轨绕天极（Celestial pole）拉长。
---
{@body
  const [mins, setMins] = DIL.useState(15);
  const ratio = mins / 120;
  const d1 = round(14 + ratio * 75);
  const d2 = round(22 + ratio * 125);
  const d3 = round(30 + ratio * 175);
  const d4 = round(38 + ratio * 230);
  const d5 = round(48 + ratio * 290);
}
<stack gap={2}>
  <caption align="start">Star trails curve because Earth rotates.</caption>
  <svg viewBox="0 0 560 300" role="img" aria-label="星轨曝光示意图">
    <rect x="0" y="0" width="560" height="300" rx="16" fill="#0b1322"/>
    <g fill="none" stroke-linecap="round">
      <circle cx="280" cy="142" r="28" stroke="#9ec5ff" stroke-opacity="0.48" stroke-width="1.6" stroke-dasharray="{d1} 400" transform="rotate(-35 280 142)"/>
      <circle cx="280" cy="142" r="44" stroke="#cfe2ff" stroke-opacity="0.62" stroke-width="1.8" stroke-dasharray="{d1} 400" transform="rotate(62 280 142)"/>
      <circle cx="280" cy="142" r="62" stroke="#8fb8f0" stroke-opacity="0.52" stroke-width="1.5" stroke-dasharray="{d2} 500" transform="rotate(148 280 142)"/>
      <circle cx="280" cy="142" r="78" stroke="#dcebff" stroke-opacity="0.68" stroke-width="1.8" stroke-dasharray="{d2} 600" transform="rotate(-118 280 142)"/>
      <circle cx="280" cy="142" r="96" stroke="#98bcf0" stroke-opacity="0.55" stroke-width="1.6" stroke-dasharray="{d3} 700" transform="rotate(14 280 142)"/>
      <circle cx="280" cy="142" r="114" stroke="#cfe2ff" stroke-opacity="0.6" stroke-width="1.7" stroke-dasharray="{d3} 800" transform="rotate(195 280 142)"/>
      <circle cx="280" cy="142" r="134" stroke="#88b0ea" stroke-opacity="0.5" stroke-width="1.5" stroke-dasharray="{d4} 900" transform="rotate(-68 280 142)"/>
      <circle cx="280" cy="142" r="154" stroke="#dcebff" stroke-opacity="0.58" stroke-width="1.8" stroke-dasharray="{d4} 1100" transform="rotate(112 280 142)"/>
      <circle cx="280" cy="142" r="176" stroke="#98bcf0" stroke-opacity="0.46" stroke-width="1.5" stroke-dasharray="{d5} 1200" transform="rotate(-155 280 142)"/>
      <circle cx="280" cy="142" r="198" stroke="#cfe2ff" stroke-opacity="0.52" stroke-width="1.7" stroke-dasharray="{d5} 1400" transform="rotate(34 280 142)"/>
      <circle cx="280" cy="142" r="222" stroke="#88b0ea" stroke-opacity="0.42" stroke-width="1.5" stroke-dasharray="{d5} 1500" transform="rotate(242 280 142)"/>
      <circle cx="280" cy="142" r="246" stroke="#dcebff" stroke-opacity="0.45" stroke-width="1.6" stroke-dasharray="{d5} 1600" transform="rotate(-22 280 142)"/>
      <circle cx="280" cy="142" r="54" stroke="#a8c9f8" stroke-opacity="0.44" stroke-width="1.4" stroke-dasharray="{d1} 450" transform="rotate(250 280 142)"/>
      <circle cx="280" cy="142" r="88" stroke="#e4f0ff" stroke-opacity="0.55" stroke-width="1.5" stroke-dasharray="{d2} 650" transform="rotate(86 280 142)"/>
      <circle cx="280" cy="142" r="124" stroke="#a8c9f8" stroke-opacity="0.48" stroke-width="1.5" stroke-dasharray="{d3} 850" transform="rotate(-12 280 142)"/>
      <circle cx="280" cy="142" r="165" stroke="#e4f0ff" stroke-opacity="0.48" stroke-width="1.6" stroke-dasharray="{d4} 1150" transform="rotate(158 280 142)"/>
    </g>
    <circle cx="280" cy="142" r="4.5" fill="#f7c96e"/>
    <text x="296" y="132" font-size="14" font-weight="500" fill="#dbe6f7">Celestial pole</text>
    <text x="20" y="280" font-size="13" fill="#90a2bd">Same sky · fixed camera</text>
  </svg>
  <slider bind="mins" label="Exposure time" min={5} max={120} step={5} unit=" min" />
</stack>
```

---

## 2. 5K 跑步成绩折线图（原生 `<chart yFormat="duration" selected>` + 无标签 `<choice>`）

用原生 `duration`（`mm:ss`）纵轴格式化、`selected` 当前点双圈高亮与数组 `.find(...)` 驱动成绩对比。

```garden compose #doc-oai-five-ks
caption: 切换任意一次 5K（1–8），原生 Chart 按 duration（mm:ss）格式绘制并用 selected 双圈高亮当前节点。
---
{@body
  const [run, setRun] = DIL.useState(8);
  const runs = [
    { r: 1, s: 1690, diff: "Baseline" },
    { r: 2, s: 1645, diff: "0:45 faster" },
    { r: 3, s: 1665, diff: "0:25 faster" },
    { r: 4, s: 1605, diff: "1:25 faster" },
    { r: 5, s: 1612, diff: "1:18 faster" },
    { r: 6, s: 1572, diff: "1:58 faster" },
    { r: 7, s: 1560, diff: "2:10 faster" },
    { r: 8, s: 1540, diff: "2:30 faster" },
  ];
  const cur = runs.find(item => item.r == run);
}
<stack gap={2}>
  <caption align="start">You’ve gone from 28:10 to 25:40.</caption>
  <chart data={runs} x={r} selected={run} yFormat="duration" yMin={1500} yMax={1720} height={180}>
    <line y={s} label="5K 用时" tone="new" format="duration" />
  </chart>
  <columns gap={3} min={180}>
    <stat label="Selected run" value={"Run " + run + " · " + duration(cur.s)} size="sm" />
    <stat label="Versus first run" value={cur.diff} tone="new" size="sm" />
  </columns>
  <choice bind="run" style="segmented" options={[1, 2, 3, 4, 5, 6, 7, 8]} />
</stack>
```

---

## 3. 草稿 Diff 切换（无标签 `<choice>` + `{#if}` 直接承载 `<html>` 岛）

在 Diff / Original / Revised 三态之间切换，查看行内删除线与新增高亮。

```garden compose #doc-oai-draft-diff
caption: 在 Diff / Original / Revised 之间切换，查看删改高亮。
---
{@body
  const [view, setView] = DIL.useState("diff");
}
<stack gap={2}>
  <caption align="start">Launch moves to Thursday, and Support now signs off.</caption>
  <choice bind="view" style="segmented" options={[
    { value: "diff", label: "Diff" },
    { value: "original", label: "Original" },
    { value: "revised", label: "Revised" }
  ]} />
  {#if view == "diff"}
    <html>
      <p style="margin:4px 0 8px;font-size:16px;line-height:1.7">The beta opens <del style="color:var(--muted)">Tuesday</del> <span style="background-color:color-mix(in srgb, #22a06b 18%, var(--paper));padding:1px 5px;border-radius:5px">Thursday</span>. Get approval from Design <span style="background-color:color-mix(in srgb, #22a06b 18%, var(--paper));padding:1px 5px;border-radius:5px">and Support</span> before launch. Invite 50 teams.</p>
      <p style="margin:0;font-size:13px;color:var(--muted);display:flex;gap:14px;align-items:center"><span><del>Removed</del></span><span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background-color:color-mix(in srgb, #22a06b 32%, var(--paper));margin-right:5px;vertical-align:middle"></span>Added</span></p>
    </html>
  {:else if view == "original"}
    <html>
      <p style="margin:4px 0;font-size:16px;line-height:1.7">The beta opens Tuesday. Get approval from Design before launch. Invite 50 teams.</p>
    </html>
  {:else}
    <html>
      <p style="margin:4px 0;font-size:16px;line-height:1.7">The beta opens Thursday. Get approval from Design and Support before launch. Invite 50 teams.</p>
    </html>
  {/if}
</stack>
```

---

## 4. 贝果配方按数量换算（纯原生 Play `<stepper>` + `<table>`）

```garden compose #doc-oai-bagel-scaler
caption: 点击加减号调整贝果数量，食材配比按 7/3 比例实时换算。
---
{@body
  const [bagels, setBagels] = DIL.useState(7);
  const flour = round(bagels * 75);
  const water = round(bagels * 45);
  const salt = round(bagels * 2);
}
<stack gap={2}>
  <caption align="start">For {bagels} bagels, multiply the 3-bagel recipe by {bagels}/3.</caption>
  <stepper bind="bagels" label="🥯 Bagel Recipe" min={1} max={24} step={1} />
  <table columns={["Amount"]}>
    <row label="Bread flour" cells={[flour + " g"]} />
    <row label="Water" cells={[water + " g"]} />
    <row label="Salt" cells={[salt + " g"]} />
  </table>
</stack>
```

---

## 5. 跨时区清醒交集（Play `<slider>` + `<columns>` + 响应式 `<svg>`）

```garden compose #doc-oai-timezone-awake
caption: 拖动旧金山时刻，实时联动伦敦时间、清醒状态与 24 小时交集进度条。
---
{@body
  const [sfHour, setSfHour] = DIL.useState(10);
  const lonHour = (sfHour + 8) % 24;
  const sf12 = sfHour % 12 == 0 ? 12 : sfHour % 12;
  const lon12 = lonHour % 12 == 0 ? 12 : lonHour % 12;
  const sfClock = sf12 + ":00 " + (sfHour < 12 ? "am" : "pm");
  const lonClock = lon12 + ":00 " + (lonHour < 12 ? "am" : "pm");
  const sfAwake = sfHour >= 7 && sfHour < 23;
  const lonAwake = lonHour >= 7 && lonHour < 23;
  const markerX = round(130 + (sfHour / 24) * 410);
}
<stack gap={2}>
  <caption align="start">With 7 am–11 pm days, you overlap for 8 hours.</caption>
  <columns gap={2} min={180}>
    <card title="San Francisco · PDT" tone={sfAwake ? "plain" : "muted"}>
      <stat label={sfAwake ? "☀ Awake" : "☾ Asleep"} value={sfClock} tone={sfAwake ? "new" : "plain"} size="sm" />
    </card>
    <card title="London · BST" tone={lonAwake ? "plain" : "muted"}>
      <stat label={lonAwake ? "☀ Awake" : "☾ Asleep"} value={lonClock} tone={lonAwake ? "new" : "plain"} size="sm" />
    </card>
  </columns>
  <svg viewBox="0 0 560 116" role="img" aria-label="旧金山与伦敦 24 小时清醒交集条">
    <g font-size="13" fill="var(--ink, #171717)">
      <text x="8" y="24">San Francisco</text>
      <text x="8" y="54">London</text>
      <text x="8" y="84">Both awake</text>
    </g>
    <g fill="color-mix(in srgb, var(--ink, #171717) 8%, transparent)">
      <rect x="130" y="12" width="410" height="16" rx="4"/>
      <rect x="130" y="42" width="410" height="16" rx="4"/>
      <rect x="130" y="72" width="410" height="16" rx="4"/>
    </g>
    <rect x="250" y="12" width="273" height="16" rx="4" fill="#8b96a6"/>
    <rect x="130" y="42" width="256" height="16" rx="4" fill="#8b96a6"/>
    <rect x="523" y="42" width="17" height="16" rx="4" fill="#8b96a6"/>
    <rect x="250" y="72" width="137" height="16" rx="4" fill="#16a34a"/>
    <g stroke="#d49b38" stroke-width="3" stroke-linecap="round">
      <line x1={markerX} y1="10" x2={markerX} y2="30"/>
      <line x1={markerX} y1="40" x2={markerX} y2="60"/>
      <line x1={markerX} y1="70" x2={markerX} y2="90"/>
    </g>
    <g font-size="12" fill="var(--muted, #666)" text-anchor="middle">
      <text x="138" y="108">12 am</text>
      <text x="233" y="108">6 am</text>
      <text x="335" y="108">12 pm</text>
      <text x="438" y="108">6 pm</text>
      <text x="532" y="108">12 am</text>
    </g>
  </svg>
  <slider bind="sfHour" label="San Francisco hour" min={0} max={23} step={1} unit=":00" />
</stack>
```

---

## 6. 三对二拍子节拍器（Play 动态卡片配色 + 响应式 `<svg>`）

利用 Play `<card>` 支持的动态表达式 `backgroundColor` / `color`，按拍子实时切换左右手高亮状态。

```garden compose #doc-oai-polyrhythm
caption: 点击 Next pulse 或任意拍子，观察左手（2 拍）与右手（3 拍）如何交替合拍。
---
{@body
  const [pulse, setPulse] = DIL.useState(1);
  const leftHit = pulse == 1 || pulse == 4;
  const rightHit = pulse == 1 || pulse == 3 || pulse == 5;
  const nextPulse = pulse == 6 ? 1 : pulse + 1;
  const activeX = 16 + (pulse - 1) * 90;
}
<stack gap={2}>
  <caption align="start">We’ll use your left hand for 2 and right hand for 3. Step {pulse} of 6.</caption>
  <svg viewBox="0 0 560 76" role="img" aria-label="6 拍节奏网格">
    <g fill="color-mix(in srgb, var(--ink, #171717) 3%, var(--paper, #ffffff))" stroke="color-mix(in srgb, var(--ink, #171717) 14%, transparent)" stroke-width="1.2">
      <rect x="16" y="8" width="78" height="60" rx="10"/>
      <rect x="106" y="8" width="78" height="60" rx="10"/>
      <rect x="196" y="8" width="78" height="60" rx="10"/>
      <rect x="286" y="8" width="78" height="60" rx="10"/>
      <rect x="376" y="8" width="78" height="60" rx="10"/>
      <rect x="466" y="8" width="78" height="60" rx="10"/>
    </g>
    <rect x={activeX} y="8" width="78" height="60" rx="10" fill="none" stroke="var(--ink, #171717)" stroke-width="2.2"/>
    <g font-size="16" font-weight="600" fill="var(--ink, #171717)" text-anchor="middle">
      <text x="55" y="34">1</text>
      <text x="145" y="34">2</text>
      <text x="235" y="34">3</text>
      <text x="325" y="34">4</text>
      <text x="415" y="34">5</text>
      <text x="505" y="34">6</text>
    </g>
    <rect x="30" y="45" width="50" height="6" rx="3" fill="#198eb2"/>
    <rect x="30" y="55" width="50" height="6" rx="3" fill="#d97b24"/>
    <rect x="120" y="45" width="50" height="6" rx="3" fill="color-mix(in srgb, var(--ink, #171717) 10%, transparent)"/>
    <rect x="120" y="55" width="50" height="6" rx="3" fill="color-mix(in srgb, var(--ink, #171717) 10%, transparent)"/>
    <rect x="210" y="45" width="50" height="6" rx="3" fill="color-mix(in srgb, var(--ink, #171717) 10%, transparent)"/>
    <rect x="210" y="55" width="50" height="6" rx="3" fill="#d97b24"/>
    <rect x="300" y="45" width="50" height="6" rx="3" fill="#198eb2"/>
    <rect x="300" y="55" width="50" height="6" rx="3" fill="color-mix(in srgb, var(--ink, #171717) 10%, transparent)"/>
    <rect x="390" y="45" width="50" height="6" rx="3" fill="color-mix(in srgb, var(--ink, #171717) 10%, transparent)"/>
    <rect x="390" y="55" width="50" height="6" rx="3" fill="#d97b24"/>
    <rect x="480" y="45" width="50" height="6" rx="3" fill="color-mix(in srgb, var(--ink, #171717) 10%, transparent)"/>
    <rect x="480" y="55" width="50" height="6" rx="3" fill="color-mix(in srgb, var(--ink, #171717) 10%, transparent)"/>
  </svg>
  <columns gap={2} min={180}>
    <card title="✋ Left hand" tone={leftHit ? "accent" : "muted"}>
      <badge tone={leftHit ? "accent" : "muted"}>{leftHit ? "Clap" : "Rest"}</badge>
    </card>
    <card title="🤚 Right hand" backgroundColor={rightHit ? "#fdf3e7" : "transparent"} color={rightHit ? "#a65611" : "#666666"}>
      <badge tone={rightHit ? "new" : "muted"}>{rightHit ? "Clap" : "Rest"}</badge>
    </card>
  </columns>
  <stack direction="row" gap={2} align="center" justify="between">
    <choice bind="pulse" style="segmented" options={[1, 2, 3, 4, 5, 6]} />
    <button onClick={setPulse(nextPulse)} tone="accent">Next pulse ›</button>
  </stack>
</stack>
```

---

## 7. 四种回复格式定性对比矩阵（静态 `<html>` 岛圆点矩阵）

```garden compose
<figure frame="none">
  <stack gap={3}>
    <html>
      <div style="overflow-x:auto">
        <div style="display:grid;grid-template-columns:minmax(150px,1.5fr) repeat(4,minmax(84px,1fr));align-items:center;font-size:14px;line-height:1.5;min-width:520px">
          <span style="padding:10px 8px 10px 0;font-weight:600;color:var(--ink)">Dimension</span>
          <span style="text-align:center;padding:10px 8px;font-weight:600;color:var(--ink)">Markdown</span>
          <span style="text-align:center;padding:10px 8px;font-weight:600;color:var(--ink)">Prebuilt card</span>
          <span style="text-align:center;padding:10px 8px;font-weight:600;color:var(--ink)">HTML / JS</span>
          <span style="text-align:center;padding:10px 0 10px 8px;font-weight:600;color:var(--ink)">Intelligent UI</span>
          <span style="grid-column:1 / -1;height:0;border-top:1px solid color-mix(in srgb, var(--ink) 22%, transparent)"></span>
          <span style="padding:14px 8px 14px 0;color:var(--ink)">Model expressivity</span>
          <span style="text-align:center;padding:14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;border:1.5px solid #3b7ef6;box-sizing:border-box"></span></span>
          <span style="text-align:center;padding:14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;border:1.5px solid #3b7ef6;box-sizing:border-box;overflow:hidden"><span style="display:block;width:50%;height:100%;background-color:#3b7ef6"></span></span></span>
          <span style="text-align:center;padding:14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;background-color:#3b7ef6"></span></span>
          <span style="text-align:center;padding:14px 0 14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;background-color:#3b7ef6"></span></span>
          <span style="grid-column:1 / -1;height:0;border-top:1px solid color-mix(in srgb, var(--rule) 70%, var(--paper))"></span>
          <span style="padding:14px 8px 14px 0;color:var(--ink)">Range of requests</span>
          <span style="text-align:center;padding:14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;background-color:#3b7ef6"></span></span>
          <span style="text-align:center;padding:14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;border:1.5px solid #3b7ef6;box-sizing:border-box"></span></span>
          <span style="text-align:center;padding:14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;background-color:#3b7ef6"></span></span>
          <span style="text-align:center;padding:14px 0 14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;background-color:#3b7ef6"></span></span>
          <span style="grid-column:1 / -1;height:0;border-top:1px solid color-mix(in srgb, var(--rule) 70%, var(--paper))"></span>
          <span style="padding:14px 8px 14px 0;color:var(--ink)">Response speed</span>
          <span style="text-align:center;padding:14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;background-color:#3b7ef6"></span></span>
          <span style="text-align:center;padding:14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;background-color:#3b7ef6"></span></span>
          <span style="text-align:center;padding:14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;border:1.5px solid #3b7ef6;box-sizing:border-box;overflow:hidden"><span style="display:block;width:50%;height:100%;background-color:#3b7ef6"></span></span></span>
          <span style="text-align:center;padding:14px 0 14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;background-color:#3b7ef6"></span></span>
          <span style="grid-column:1 / -1;height:0;border-top:1px solid color-mix(in srgb, var(--rule) 70%, var(--paper))"></span>
          <span style="padding:14px 8px 14px 0;color:var(--ink)">Platform-native rendering</span>
          <span style="text-align:center;padding:14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;background-color:#3b7ef6"></span></span>
          <span style="text-align:center;padding:14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;background-color:#3b7ef6"></span></span>
          <span style="text-align:center;padding:14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;border:1.5px solid #3b7ef6;box-sizing:border-box"></span></span>
          <span style="text-align:center;padding:14px 0 14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;background-color:#3b7ef6"></span></span>
          <span style="grid-column:1 / -1;height:0;border-top:1px solid color-mix(in srgb, var(--rule) 70%, var(--paper))"></span>
          <span style="padding:14px 8px 14px 0;color:var(--ink)">Streaming</span>
          <span style="text-align:center;padding:14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;background-color:#3b7ef6"></span></span>
          <span style="text-align:center;padding:14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;border:1.5px solid #3b7ef6;box-sizing:border-box;overflow:hidden"><span style="display:block;width:50%;height:100%;background-color:#3b7ef6"></span></span></span>
          <span style="text-align:center;padding:14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;border:1.5px solid #3b7ef6;box-sizing:border-box;overflow:hidden"><span style="display:block;width:50%;height:100%;background-color:#3b7ef6"></span></span></span>
          <span style="text-align:center;padding:14px 0 14px 8px"><span style="display:inline-block;width:14px;height:14px;border-radius:999px;background-color:#3b7ef6"></span></span>
          <span style="grid-column:1 / -1;height:0;border-top:1px solid color-mix(in srgb, var(--rule) 70%, var(--paper))"></span>
        </div>
      </div>
      <p style="margin:12px 0 0;font-size:12px;color:var(--muted);display:flex;gap:18px;align-items:center"><span style="display:inline-flex;align-items:center;gap:6px"><span style="display:inline-block;width:12px;height:12px;border-radius:999px;border:1.5px solid #3b7ef6;box-sizing:border-box"></span>Limited</span><span style="display:inline-flex;align-items:center;gap:6px"><span style="display:inline-block;width:12px;height:12px;border-radius:999px;border:1.5px solid #3b7ef6;box-sizing:border-box;overflow:hidden"><span style="display:block;width:50%;height:100%;background-color:#3b7ef6"></span></span>Partial</span><span style="display:inline-flex;align-items:center;gap:6px"><span style="display:inline-block;width:12px;height:12px;border-radius:999px;background-color:#3b7ef6"></span>Strong</span></p>
    </html>
  </stack>
</figure>
```

---

## 8. 天气对比 Before / After（静态 Compose 双栏对比卡 + `<svg>` 曲线）

```garden compose
<figure frame="none">
  <stack gap={3}>
    <row justify="end">
      <card border="none" radius="full" padding={2} background="surface-muted">
        <text size="sm">Compare Sunday’s weather in Seattle and Portland</text>
      </card>
    </row>
    <columns gap={4} min={280}>
      <card border="subtle" radius="lg" padding={4} background="transparent">
        <title size="sm">Before · Prebuilt answer cards</title>
        <text size="sm">Both cities look cool on Sunday, with Portland a few degrees warmer than Seattle.</text>
        <card border="subtle" radius="md" padding={3} background="transparent">
          <text size="sm">Seattle, WA</text>
          <row align="center" gap={2} wrap="nowrap">
            <title size="xl">53°</title>
            <text size="sm" tone="muted">F / C</text>
          </row>
          <text size="sm">Patchy Fog then Partly Sunny</text>
          <row gap={1} wrap="nowrap">
            <card size="sm" border="none" background="transparent"><text size="sm" tone="muted">Sat</text><title size="sm">54°</title><text size="sm" tone="muted">43°</text></card>
            <card size="sm" border="none" backgroundColor="#fbf1e4" color="#1b1a18"><text size="sm">Sun</text><title size="sm">53°</title><text size="sm" tone="muted">40°</text></card>
            <card size="sm" border="none" background="transparent"><text size="sm" tone="muted">Mon</text><title size="sm">53°</title><text size="sm" tone="muted">46°</text></card>
            <card size="sm" border="none" background="transparent"><text size="sm" tone="muted">Tue</text><title size="sm">57°</title><text size="sm" tone="muted">46°</text></card>
            <card size="sm" border="none" background="transparent"><text size="sm" tone="muted">Wed</text><title size="sm">57°</title><text size="sm" tone="muted">49°</text></card>
          </row>
          <svg viewBox="0 0 320 68" role="img" aria-label="西雅图小时温度曲线">
            <defs>
              <linearGradient id="tempGradDoc" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#f2b872" stop-opacity="0.38"/>
                <stop offset="100%" stop-color="#f2b872" stop-opacity="0"/>
              </linearGradient>
            </defs>
            <path d="M 10 42 C 60 44, 110 40, 160 32 C 200 24, 240 28, 310 42 L 310 56 L 10 56 Z" fill="url(#tempGradDoc)"/>
            <path d="M 10 42 C 60 44, 110 40, 160 32 C 200 24, 240 28, 310 42" fill="none" stroke="var(--ink, #171717)" stroke-width="1.8"/>
            <g fill="var(--ink, #171717)" font-size="11" text-anchor="middle">
              <circle cx="40" cy="43" r="2.6"/><text x="40" y="34">45°</text>
              <circle cx="100" cy="42" r="2.6"/><text x="100" y="33">44°</text>
              <circle cx="160" cy="32" r="2.6"/><text x="160" y="22">50°</text>
              <circle cx="220" cy="27" r="2.6"/><text x="220" y="17">53°</text>
              <circle cx="280" cy="38" r="2.6"/><text x="280" y="28">45°</text>
            </g>
            <g fill="var(--muted, #888)" font-size="10" text-anchor="middle">
              <text x="40" y="64">3am</text><text x="100" y="64">6am</text><text x="160" y="64">12pm</text><text x="220" y="64">3pm</text><text x="280" y="64">9pm</text>
            </g>
          </svg>
        </card>
        <card border="subtle" radius="md" padding={3} background="transparent">
          <text size="sm">Portland, OR</text>
          <row align="center" gap={2} wrap="nowrap">
            <title size="xl">56°</title>
            <text size="sm" tone="muted">F / C</text>
          </row>
          <text size="sm" tone="muted">Areas Of Fog then Mostly Sunny</text>
        </card>
      </card>

      <card border="subtle" radius="lg" padding={4} background="transparent">
        <title size="sm">After · Intelligent UI</title>
        <text size="sm">For **Sunday**, both Seattle and Portland are looking pleasantly dry, with sunshine developing through the day. Portland will be slightly warmer and sunnier earlier.</text>
        <title size="sm">Seattle vs. Portland</title>
        <grid cols={2} gap={2}>
          <card border="subtle" radius="md" padding={3} background="transparent">
            <text size="sm">Seattle, WA</text>
            <title size="xl">53°F</title>
            <text size="sm">⛅ Fog → Sun</text>
            <text size="sm" tone="muted">Low: 38°F</text>
            <divider/>
            <text size="sm" tone="muted">Rain chance</text>
            <text size="sm">2%</text>
            <text size="sm" tone="muted">Best sunshine</text>
            <text size="sm">1–5 PM</text>
          </card>
          <card border="subtle" radius="md" padding={3} background="transparent">
            <text size="sm">Portland, OR</text>
            <title size="xl">56°F</title>
            <text size="sm">☀ Mostly sunny</text>
            <text size="sm" tone="muted">Low: 39°F</text>
            <divider/>
            <text size="sm" tone="muted">Rain chance</text>
            <text size="sm">3%</text>
            <text size="sm" tone="muted">Best sunshine</text>
            <text size="sm">9 AM–5 PM</text>
          </card>
        </grid>
        <title size="sm">Which city wins?</title>
        <text size="sm">Winner: Portland</text>
        <markdown>
- **Warmer:** Portland by about 3°F.
- **More sunshine:** Portland, especially in the morning.
- **Drier:** Both are essentially rain-free.
- **Cooler mornings:** Seattle has more persistent fog.
        </markdown>
        <title size="sm">My recommendation</title>
        <text size="sm">If you’re planning outdoor activities, **Portland has the edge.** It’s a better bet for morning walks, brunch patios, and exploring outdoors.</text>
      </card>
    </columns>
  </stack>
</figure>
```

---

## 9. Bake Sale 最小交互示例（Play `<html>` 源码卡 + 无标签 `<stat>` + `<button>`）

```garden compose #doc-oai-bake-sale
caption: 左侧展示源码三段式，右侧点击 Sell a cookie 实时累加筹款额。
---
{@body
  const [n, setN] = DIL.useState(10);
  const raised = n * 2;
}
<columns gap={3} min={220}>
  <html>
    <div style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px;line-height:1.65;display:flex;flex-direction:column;gap:10px">
      <div><div style="font-size:11px;letter-spacing:0.06em;color:#2f5fa7;margin-bottom:2px">MARKDOWN</div><div style="border-left:2px solid #2f5fa7;padding-left:10px">## Bake sale</div></div>
      <div><div style="font-size:11px;letter-spacing:0.06em;color:#a04d1f;margin-bottom:2px">JAVASCRIPT</div><div style="border-left:2px solid #a04d1f;padding-left:10px">const [n, setN] = useState(10)</div></div>
      <div><div style="font-size:11px;letter-spacing:0.06em;color:#7342a6;margin-bottom:2px">JSX</div><div style="border-left:2px solid #7342a6;padding-left:10px">&#36;&#123;n * 2&#125; raised<br/>&lt;button onClick=&#123;() =&gt; setN(n + 1)&#125;&gt;<br/>&nbsp;&nbsp;Sell a cookie<br/>&lt;/button&gt;</div></div>
    </div>
  </html>
  <card title="Bake sale">
    <stat value={"$" + raised + " raised"} size="md" />
    <button onClick={setN(n + 1)} tone="accent">Sell a cookie</button>
  </card>
</columns>
```

---

## 10. 手表尺寸标注与表径对比（静态 `<svg>` + `<table variant="clean">` + `<grid cols={3}>`）

原生清爽横线表与三列等比腕围矢量对照结合，不依赖任何外部照片资源。

```garden compose
<figure frame="none">
  <card border="subtle" radius="lg" padding={4} background="transparent">
    <stack gap={3}>
      <row justify="end">
        <card border="none" radius="lg" padding={2} backgroundColor="#eaf2ff" color="#171717">
          <text size="sm">Can you show me how the main dimensions of a wristwatch are measured?</text>
        </card>
      </row>
      <text size="sm">The four main dimensions of a wristwatch are **case diameter, lug-to-lug length, case thickness, and lug width.** Together, they determine how large a watch looks and how comfortably it fits your wrist.</text>
      <card border="subtle" radius="md" padding={3} background="transparent">
        <stack gap={1}>
          <title size="md">Wristwatch dimensions</title>
          <svg viewBox="0 0 460 320" role="img" aria-label="40 mm 机械腕表四维尺寸标注图">
            <defs>
              <marker id="wArrBDoc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 1 2 L 8 5 L 1 8 Z" fill="#2563eb"/>
              </marker>
              <marker id="wArrODoc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 1 2 L 8 5 L 1 8 Z" fill="#b86b2b"/>
              </marker>
            </defs>
            <rect x="196" y="16" width="68" height="72" rx="4" fill="#8c6748"/>
            <rect x="196" y="232" width="68" height="72" rx="4" fill="#8c6748"/>
            <rect x="180" y="64" width="16" height="40" rx="6" fill="#bfc6cf"/>
            <rect x="264" y="64" width="16" height="40" rx="6" fill="#bfc6cf"/>
            <rect x="180" y="216" width="16" height="40" rx="6" fill="#bfc6cf"/>
            <rect x="264" y="216" width="16" height="40" rx="6" fill="#bfc6cf"/>
            <rect x="314" y="146" width="13" height="28" rx="3" fill="#aeb7c2" stroke="#8a94a0" stroke-width="1"/>
            <circle cx="230" cy="160" r="88" fill="#cfd6de" stroke="#9aa3ae" stroke-width="2"/>
            <circle cx="230" cy="160" r="76" fill="#172330"/>
            <g stroke="#d5dde6" stroke-width="2" stroke-linecap="round">
              <line x1="230" y1="92" x2="230" y2="103"/>
              <line x1="230" y1="217" x2="230" y2="228"/>
              <line x1="162" y1="160" x2="173" y2="160"/>
              <line x1="287" y1="160" x2="298" y2="160"/>
              <line x1="264" y1="101" x2="259" y2="109"/>
              <line x1="289" y1="126" x2="281" y2="131"/>
              <line x1="289" y1="194" x2="281" y2="189"/>
              <line x1="264" y1="219" x2="259" y2="211"/>
              <line x1="196" y1="219" x2="201" y2="211"/>
              <line x1="171" y1="194" x2="179" y2="189"/>
              <line x1="171" y1="126" x2="179" y2="131"/>
              <line x1="196" y1="101" x2="201" y2="109"/>
            </g>
            <text x="230" y="130" text-anchor="middle" font-size="9" letter-spacing="2" fill="#b7c3d0">AUTOMATIC</text>
            <line x1="230" y1="160" x2="202" y2="134" stroke="#f0f4f8" stroke-width="4" stroke-linecap="round"/>
            <line x1="230" y1="160" x2="274" y2="124" stroke="#f0f4f8" stroke-width="3" stroke-linecap="round"/>
            <line x1="230" y1="160" x2="246" y2="204" stroke="#d98a4e" stroke-width="1.4" stroke-linecap="round"/>
            <circle cx="230" cy="160" r="4" fill="#f0f4f8"/>
            <line x1="196" y1="46" x2="264" y2="46" stroke="#b86b2b" stroke-width="1.6" marker-start="url(#wArrODoc)" marker-end="url(#wArrODoc)"/>
            <line x1="264" y1="46" x2="288" y2="46" stroke="#b86b2b" stroke-width="1.2"/>
            <text x="294" y="42" font-size="13" font-weight="600" fill="#a45c20">20 mm</text>
            <text x="294" y="58" font-size="12" fill="#a45c20">Lug width</text>
            <line x1="112" y1="64" x2="180" y2="64" stroke="#2563eb" stroke-width="1.1" stroke-dasharray="3 3"/>
            <line x1="112" y1="256" x2="180" y2="256" stroke="#2563eb" stroke-width="1.1" stroke-dasharray="3 3"/>
            <line x1="118" y1="68" x2="118" y2="252" stroke="#2563eb" stroke-width="1.6" marker-start="url(#wArrBDoc)" marker-end="url(#wArrBDoc)"/>
            <text x="106" y="160" text-anchor="middle" font-size="13" font-weight="600" fill="#2563eb" transform="rotate(-90 106 160)">Lug-to-lug · 48 mm</text>
            <rect x="144" y="182" width="172" height="16" fill="#2563eb" fill-opacity="0.16"/>
            <line x1="145" y1="190" x2="315" y2="190" stroke="#2563eb" stroke-width="1.8" marker-start="url(#wArrBDoc)" marker-end="url(#wArrBDoc)"/>
            <text x="230" y="180" text-anchor="middle" font-size="13" font-weight="600" fill="#7bb2ff">40 mm</text>
          </svg>
          <text size="sm" tone="muted">Illustrated using a typical 40 mm wristwatch.</text>
        </stack>
      </card>
      <title size="md">What each measurement means</title>
      <table variant="clean">
        <thead>
          <tr><th>Dimension</th><th>How it’s measured</th><th align="end">Typical range</th></tr>
        </thead>
        <tbody>
          <tr><td>**Case diameter**</td><td>Across the case, excluding the crown</td><td align="end">36–44 mm</td></tr>
          <tr><td>**Lug-to-lug**</td><td>From the top lug tips to the bottom lug tips</td><td align="end">42–52 mm</td></tr>
          <tr><td>**Case thickness**</td><td>From the case back to the top of the crystal</td><td align="end">8–15 mm</td></tr>
          <tr><td>**Lug width**</td><td>Between the inner edges of the strap attachment points</td><td align="end">18–22 mm</td></tr>
        </tbody>
      </table>
      <title size="md">How different sizes look on a 17 cm wrist</title>
      <grid cols={3} gap={3}>
        <stack gap={1} align="center">
          <svg viewBox="0 0 180 120" role="img" aria-label="36 mm 表径佩戴比例示意">
            <rect x="6" y="6" width="168" height="108" rx="12" fill="color-mix(in srgb, var(--ink, #1c1b18) 4%, var(--paper, #faf9f5))" stroke="var(--rule, #d8d3c8)"/>
            <rect x="14" y="28" width="152" height="64" rx="22" fill="color-mix(in srgb, #c89a72 24%, var(--paper, #faf9f5))" stroke="color-mix(in srgb, #a0704a 35%, transparent)"/>
            <rect x="77" y="18" width="26" height="84" rx="4" fill="#8b949e"/>
            <circle cx="90" cy="60" r="24" fill="#cfd6de" stroke="#8a94a0" stroke-width="1.6"/>
            <circle cx="90" cy="60" r="20" fill="#e7ecf2"/>
            <line x1="90" y1="60" x2="82" y2="51" stroke="#1e293b" stroke-width="2" stroke-linecap="round"/>
            <line x1="90" y1="60" x2="101" y2="52" stroke="#1e293b" stroke-width="1.5" stroke-linecap="round"/>
          </svg>
          <title size="sm">36 mm</title>
          <text size="sm" tone="muted">Classic and understated</text>
        </stack>
        <stack gap={1} align="center">
          <svg viewBox="0 0 180 120" role="img" aria-label="40 mm 表径佩戴比例示意">
            <rect x="6" y="6" width="168" height="108" rx="12" fill="color-mix(in srgb, var(--ink, #1c1b18) 4%, var(--paper, #faf9f5))" stroke="var(--rule, #d8d3c8)"/>
            <rect x="14" y="28" width="152" height="64" rx="22" fill="color-mix(in srgb, #c89a72 24%, var(--paper, #faf9f5))" stroke="color-mix(in srgb, #a0704a 35%, transparent)"/>
            <rect x="75" y="16" width="30" height="88" rx="4" fill="#8c6748"/>
            <circle cx="90" cy="60" r="28" fill="#cfd6de" stroke="#8a94a0" stroke-width="1.6"/>
            <circle cx="90" cy="60" r="23.5" fill="#172330"/>
            <line x1="90" y1="60" x2="80" y2="50" stroke="#f0f4f8" stroke-width="2.2" stroke-linecap="round"/>
            <line x1="90" y1="60" x2="103" y2="50" stroke="#f0f4f8" stroke-width="1.6" stroke-linecap="round"/>
          </svg>
          <title size="sm">40 mm</title>
          <text size="sm" tone="muted">Balanced everyday size</text>
        </stack>
        <stack gap={1} align="center">
          <svg viewBox="0 0 180 120" role="img" aria-label="44 mm 表径佩戴比例示意">
            <rect x="6" y="6" width="168" height="108" rx="12" fill="color-mix(in srgb, var(--ink, #1c1b18) 4%, var(--paper, #faf9f5))" stroke="var(--rule, #d8d3c8)"/>
            <rect x="14" y="28" width="152" height="64" rx="22" fill="color-mix(in srgb, #c89a72 24%, var(--paper, #faf9f5))" stroke="color-mix(in srgb, #a0704a 35%, transparent)"/>
            <rect x="73" y="13" width="34" height="94" rx="4" fill="#3a4552"/>
            <circle cx="90" cy="60" r="32" fill="#2b3847" stroke="#64748b" stroke-width="1.6"/>
            <circle cx="90" cy="60" r="26.5" fill="#0f7490"/>
            <line x1="90" y1="60" x2="78" y2="49" stroke="#f8fafc" stroke-width="2.4" stroke-linecap="round"/>
            <line x1="90" y1="60" x2="105" y2="48" stroke="#f8fafc" stroke-width="1.8" stroke-linecap="round"/>
          </svg>
          <title size="sm">44 mm</title>
          <text size="sm" tone="muted">Bold and sporty</text>
        </stack>
      </grid>
      <text size="sm">**Lug-to-lug length is arguably the most important measurement for fit.** Ideally, the lugs should not extend beyond the edges of your wrist.</text>
    </stack>
  </card>
</figure>
```

---

## 11. 海岸日落方位角模拟器（Play `<slider ticks>` + 三角函数 `<svg>`）

```garden compose #doc-oai-sunset-sim
caption: 拖动日期滑杆或点击 Winter / Spring / Summer，罗盘上的太阳与方位角按三角函数实时移动。
---
{@body
  const [day, setDay] = DIL.useState(172);
  const rad = ((day - 80) / 365) * 2 * PI;
  const bearing = round(270 + 30 * sin(rad));
  const theta = ((bearing - 270) * PI) / 180;
  const sunX = round(240 + 132 * sin(theta));
  const sunY = round(184 - 132 * cos(theta));
  const mIdx = min(11, floor(day / 30.5));
  const mNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const mDay = max(1, min(30, round(day - mIdx * 30.4)));
  const dateStr = mNames[mIdx] + " " + mDay;
}
<stack gap={2}>
  <svg viewBox="0 0 560 176" role="img" aria-label="全年三个季节的海岸日落位置对比">
    <defs>
      <linearGradient id="skyGradOai" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#87a6c2"/>
        <stop offset="68%" stop-color="#efd4b0"/>
        <stop offset="100%" stop-color="#f7dfbd"/>
      </linearGradient>
    </defs>
    <rect x="8" y="8" width="544" height="118" rx="12" fill="url(#skyGradOai)"/>
    <rect x="8" y="122" width="544" height="46" rx="0" fill="#466985"/>
    <g font-size="13" font-weight="500" fill="#1e2d3d" text-anchor="middle">
      <text x="116" y="34">December</text>
      <text x="280" y="34">March / Sept.</text>
      <text x="444" y="34">June</text>
    </g>
    <path d="M 52 54 Q 108 72 118 118" fill="none" stroke="#e98444" stroke-width="2" stroke-dasharray="4 4"/>
    <path d="M 222 54 Q 272 72 282 118" fill="none" stroke="#f2ae3b" stroke-width="2" stroke-dasharray="4 4"/>
    <path d="M 384 54 Q 434 72 444 118" fill="none" stroke="#f6d55c" stroke-width="2" stroke-dasharray="4 4"/>
    <circle cx="118" cy="118" r="14" fill="#ee813c"/>
    <circle cx="282" cy="118" r="14" fill="#f7b73f"/>
    <circle cx="444" cy="118" r="14" fill="#fce166"/>
    <g stroke-linecap="round" stroke-width="2.5">
      <line x1="102" y1="136" x2="134" y2="136" stroke="#ee813c" stroke-opacity="0.7"/>
      <line x1="94" y1="146" x2="142" y2="146" stroke="#ee813c" stroke-opacity="0.45"/>
      <line x1="266" y1="136" x2="298" y2="136" stroke="#f7b73f" stroke-opacity="0.7"/>
      <line x1="258" y1="146" x2="306" y2="146" stroke="#f7b73f" stroke-opacity="0.45"/>
      <line x1="428" y1="136" x2="460" y2="136" stroke="#fce166" stroke-opacity="0.7"/>
      <line x1="420" y1="146" x2="468" y2="146" stroke="#fce166" stroke-opacity="0.45"/>
    </g>
  </svg>
  <columns gap={3} min={180}>
    <stat label="Simulated date" value={dateStr} size="sm" />
    <stat label="Sunset bearing" value={bearing + "°"} tone="accent" size="sm" />
  </columns>
  <svg viewBox="0 0 480 212" role="img" aria-label="日落方位角半圆罗盘模拟器">
    <path d="M 108 184 A 132 132 0 0 1 372 184 Z" fill="color-mix(in srgb, #6b8eb3 10%, var(--paper, #ffffff))" stroke="color-mix(in srgb, var(--ink, #171717) 26%, transparent)" stroke-width="1.2"/>
    <path d="M 174 70 A 132 132 0 0 1 306 70" fill="none" stroke="#e5b880" stroke-width="4" stroke-linecap="round"/>
    <line x1="240" y1="52" x2="240" y2="184" stroke="color-mix(in srgb, var(--ink, #171717) 24%, transparent)" stroke-width="1.2" stroke-dasharray="4 4"/>
    <line x1="240" y1="184" x2={sunX} y2={sunY} stroke="#e3922d" stroke-width="2.4" stroke-dasharray="5 4"/>
    <circle cx="240" cy="184" r="5.5" fill="var(--ink, #171717)"/>
    <circle cx={sunX} cy={sunY} r="11" fill="#f7b731" stroke="#ffffff" stroke-width="2"/>
    <g font-size="13" fill="var(--ink, #171717)" text-anchor="middle">
      <text x="240" y="34">W · 270°</text>
      <text x="150" y="58" font-size="12" fill="var(--muted, #666)">Winter (240°)</text>
      <text x="330" y="58" font-size="12" fill="var(--muted, #666)">Summer (300°)</text>
      <text x="108" y="204">S</text>
      <text x="372" y="204">N</text>
    </g>
  </svg>
  <slider bind="day" label="Day of year (Jan → Dec)" min={1} max={365} step={1} ticks={["Jan", "Apr", "Jul", "Oct", "Dec"]} />
  <stack direction="row" gap={2} justify="center">
    <button onClick={setDay(355)} tone={day >= 330 || day <= 30 ? "accent" : "plain"}>Winter</button>
    <button onClick={setDay(80)} tone={day >= 60 && day <= 110 ? "accent" : "plain"}>Spring</button>
    <button onClick={setDay(172)} tone={day >= 150 && day <= 200 ? "accent" : "plain"}>Summer</button>
  </stack>
</stack>
```

---

## 12. 四种格式流式时间轴（Play 进度滑杆 + 响应式 `<svg>`）

```garden compose #doc-oai-stream-timeline
caption: 拖动生成时间进度 t，对比四种格式何时首字出现（蓝竖线）、何时控件可交互（橙菱形）。
---
{@body
  const [t, setT] = DIL.useState(52);
  const wMd = min(132, round(t * 3.8));
  const wSite = min(370, round(t * 3.8));
  const wHtml = min(230, round(t * 3.8));
  const wIui = min(145, round(t * 3.8));
  const siteDone = t >= 95;
  const htmlDone = t >= 60;
  const iuiReady = t >= 10;
}
<stack gap={2}>
  <slider bind="t" label="流式播放进度" min={5} max={100} step={1} unit="%" />
  <svg viewBox="0 0 640 330" role="img" aria-label="四种回复格式流式时间轴对比">
    <g font-size="14" font-weight="600" fill="var(--ink, #171717)">
      <text x="10" y="24">Markdown</text>
      <text x="10" y="96">Site building</text>
      <text x="10" y="168">Streaming HTML</text>
      <text x="10" y="240">Intelligent UI</text>
    </g>
    <g stroke="color-mix(in srgb, var(--rule, #e5e5e5) 85%, transparent)" stroke-width="1">
      <line x1="10" y1="72" x2="630" y2="72"/>
      <line x1="10" y1="144" x2="630" y2="144"/>
      <line x1="10" y1="216" x2="630" y2="216"/>
      <line x1="10" y1="288" x2="630" y2="288"/>
    </g>
    <rect x="10" y="38" width="132" height="10" rx="4" fill="#d9ebff"/>
    <rect x="10" y="38" width={wMd} height="10" rx="4" fill="#9bc7ff"/>
    <g stroke="#2f74e8" stroke-width="2"><line x1="38" y1="32" x2="38" y2="54"/><line x1="88" y1="32" x2="88" y2="54"/><line x1="122" y1="32" x2="122" y2="54"/></g>
    <rect x="540" y="12" width="84" height="48" rx="6" fill="var(--paper, #ffffff)" stroke="var(--ink, #171717)" stroke-width="1.3"/>
    <rect x="548" y="25" width="44" height="5" rx="2" fill="#999"/>
    <rect x="548" y="36" width="64" height="3.5" rx="1.5" fill="#d0d0d0"/>

    <rect x="10" y="110" width="370" height="10" rx="4" fill="#eaf2ff"/>
    <rect x="10" y="110" width={wSite} height="10" rx="4" fill="#b4d5ff"/>
    <rect x="12" y="110" width="42" height="10" rx="5" fill="#e5dcff" stroke="#7c5ce6" stroke-width="1.3"/>
    <rect x="58" y="110" width="22" height="10" rx="5" fill="#fce1f1" stroke="#d9539b" stroke-width="1.3"/>
    <rect x="216" y="110" width="54" height="10" rx="5" fill="#f3eaff" stroke="#b9a4f4" stroke-width="1.2"/>
    <rect x="276" y="110" width="42" height="10" rx="5" fill="#fce8f4" stroke="#e39fc3" stroke-width="1.2"/>
    <rect x="324" y="110" width="44" height="10" rx="5" fill="#f3eaff" stroke="#b9a4f4" stroke-width="1.2"/>
    <polygon points="380,124 385,129 380,134 375,129" fill={siteDone ? "#ef7d28" : "#f8cfb0"}/>
    <rect x="540" y="84" width="84" height="48" rx="6" fill="var(--paper, #ffffff)" stroke="var(--ink, #171717)" stroke-width="1.3"/>
    <rect x="548" y="99" width="36" height="9" rx="4" fill={siteDone ? "#ef7d28" : "transparent"}/>

    <rect x="10" y="182" width="230" height="10" rx="4" fill="#eaf2ff"/>
    <rect x="10" y="182" width={wHtml} height="10" rx="4" fill="#a8d0ff"/>
    <rect x="12" y="182" width="28" height="10" rx="5" fill="#fce1f1" stroke="#d9539b" stroke-width="1.3"/>
    <rect x="68" y="182" width="16" height="10" rx="5" fill="#fce1f1" stroke="#d9539b" stroke-width="1.3"/>
    <rect x="196" y="182" width="42" height="10" rx="5" fill="#fce8f4" stroke="#e39fc3" stroke-width="1.2"/>
    <g stroke="#2f74e8" stroke-width="2"><line x1="64" y1="176" x2="64" y2="198"/><line x1="104" y1="176" x2="104" y2="198"/></g>
    <polygon points="238,196 243,201 238,206 233,201" fill={htmlDone ? "#ef7d28" : "#f8cfb0"}/>
    <rect x="540" y="156" width="84" height="48" rx="6" fill="var(--paper, #ffffff)" stroke="var(--ink, #171717)" stroke-width="1.3"/>
    <rect x="548" y="168" width="44" height="5" rx="2" fill="#999"/>
    <rect x="548" y="179" width="16" height="9" rx="4" fill={htmlDone ? "#ef7d28" : "#e2e2e2"} stroke="#666" stroke-width="0.9"/>
    <rect x="568" y="179" width="16" height="9" rx="4" fill={htmlDone ? "#ef7d28" : "#e2e2e2"} stroke="#666" stroke-width="0.9"/>

    <rect x="10" y="254" width="145" height="10" rx="4" fill="#eaf2ff"/>
    <rect x="10" y="254" width={wIui} height="10" rx="4" fill="#9bc7ff"/>
    <rect x="36" y="254" width="7" height="10" rx="3" fill="#e5dcff" stroke="#7c5ce6" stroke-width="1.2"/>
    <rect x="46" y="254" width="6" height="10" rx="3" fill="#fce1f1" stroke="#d9539b" stroke-width="1.2"/>
    <g stroke="#2f74e8" stroke-width="2"><line x1="36" y1="248" x2="36" y2="270"/><line x1="45" y1="248" x2="45" y2="270"/><line x1="96" y1="248" x2="96" y2="270"/></g>
    <polygon points="45,268 50,273 45,278 40,273" fill={iuiReady ? "#ef7d28" : "#f8cfb0"}/>
    <rect x="540" y="228" width="84" height="48" rx="6" fill="var(--paper, #ffffff)" stroke="var(--ink, #171717)" stroke-width="1.3"/>
    <rect x="548" y="240" width="44" height="5" rx="2" fill="#999"/>
    <rect x="548" y="251" width="16" height="9" rx="4" fill={iuiReady ? "#ef7d28" : "#e2e2e2"}/>
    <rect x="568" y="251" width="16" height="9" rx="4" fill={iuiReady ? "#ef7d28" : "#e2e2e2"}/>

    <g font-size="12" fill="var(--muted, #666)">
      <rect x="10" y="304" width="18" height="8" rx="3" fill="#a8d0ff"/><text x="34" y="312">Content</text>
      <rect x="96" y="304" width="18" height="8" rx="4" fill="#e5dcff" stroke="#7c5ce6" stroke-width="1.2"/><text x="120" y="312">Agentic work</text>
      <rect x="210" y="304" width="18" height="8" rx="4" fill="#fce1f1" stroke="#d9539b" stroke-width="1.2"/><text x="234" y="312">Model-authored UI code</text>
      <line x1="406" y1="300" x2="406" y2="316" stroke="#2f74e8" stroke-width="2"/><text x="414" y="312">Content appears</text>
      <polygon points="528,303 533,308 528,313 523,308" fill="#ef7d28"/><text x="539" y="312">Control usable</text>
    </g>
  </svg>
</stack>
```

---

## 13. 响应渲染架构栈（多行 `<sandbox preset="editorial">` 含真实可勾选 Launch tasks）

```garden compose #doc-oai-render-stack
caption: 点击右侧 Launch tasks 里的复选框，实时更新 1/2 done 并高亮 User interaction 回流箭头。
frame: none
---
<sandbox title="Intelligent UI 响应渲染架构栈" preset="editorial">
  <template>
    <div class="panel sec">
      <div class="labels"><span>MODEL</span><span>SERVER</span><span style="grid-column:span 2">CLIENT</span></div>
      <div class="flow">
        <div class="box gray"><div class="h">Model output</div><pre>## Launch ...
&lt;checkbox .../&gt;
&lt;checkbox .../&gt;
---
{done}/2 done</pre></div>
        <div class="arr">→</div>
        <div class="box gray"><div class="h">Compiler</div><p>Builds JS as tokens arrive.</p><div class="dots"><i></i><i></i><i></i><i></i><i></i></div></div>
        <div class="arr lbl"><span>Partial JS<br/>program</span>→</div>
        <div class="box gray"><div class="h">Runtime</div><p>Runs JS and reconciles the UI.</p></div>
        <div class="arr lbl blue"><span>Render<br/>updates</span>→</div>
        <div class="box white"><div class="h">Launch tasks</div><label class="chk"><input type="checkbox" id="c1" checked/><span>QA pass</span></label><label class="chk"><input type="checkbox" id="c2"/><span>Draft notes</span></label><div class="foot-sm" id="cnt">1/2 done</div></div>
      </div>
      <div class="ret"><div class="ret-left"><span>Server action &larr; - - - - - - - -</span><span>Saved state &larr; ————————</span></div><div class="ret-right" id="ui-ret">&#8624; User interaction &#8626;</div></div>
    </div>
  </template>
  <style>
    .labels{display:grid;grid-template-columns:1.15fr 1fr 1.1fr 1.15fr;gap:28px;font-size:11px;letter-spacing:.08em;color:var(--muted);margin-bottom:6px}
    .labels span{border-bottom:1px solid var(--bd-soft);padding-bottom:4px}
    .flow{display:grid;grid-template-columns:1.15fr 20px 1fr 56px 1.1fr 56px 1.15fr;align-items:center;gap:4px}
    .box{border-radius:10px;padding:12px;min-height:132px;display:flex;flex-direction:column;gap:6px}
    .gray{background:var(--zone)}
    .white{background:var(--paper);border:1px solid var(--bd)}
    .h{font-weight:600;font-size:14px}
    pre{margin:0;font:11.5px/1.5 ui-monospace,SFMono-Regular,monospace;white-space:pre-wrap}
    p{margin:0;font-size:12.5px;color:var(--muted)}
    .dots{display:flex;gap:5px;margin-top:4px}.dots i{width:14px;height:4px;border-radius:99px;background:#1e6ee8;display:block}
    .arr{text-align:center;color:var(--muted);font-size:15px}
    .lbl{font-size:11px;line-height:1.25}.lbl span{display:block;margin-bottom:2px}
    .blue{color:#1e6ee8}
    .chk{display:flex;align-items:center;gap:7px;cursor:pointer;font-size:13px}
    .chk input:checked + span{text-decoration:line-through;color:var(--muted)}
    .foot-sm{margin-top:auto;padding-top:6px;border-top:1px solid var(--bd-soft);font-size:12px;color:var(--muted)}
    .ret{display:flex;justify-content:space-between;margin-top:10px;padding:0 18px 0 156px;font-size:12px;color:var(--muted)}
    .ret-left{display:flex;flex-direction:column;gap:3px}
    .ret-right{color:#1e6ee8;font-weight:500;transition:opacity .15s}
    .pulse{opacity:.45}
    @media (max-width:560px){
      .labels{display:none}
      .flow{grid-template-columns:1fr;gap:8px}
      .box{min-height:auto}
      .arr{transform:rotate(90deg)}
      .lbl{transform:none;display:flex;align-items:center;justify-content:center;gap:6px}
      .ret{padding:8px 0 0;border-top:1px solid var(--bd-soft);flex-direction:column;gap:6px}
    }
  </style>
  <script>
    const c1 = document.getElementById("c1"), c2 = document.getElementById("c2"), cnt = document.getElementById("cnt"), ret = document.getElementById("ui-ret");
    function sync() {
      const n = (c1.checked ? 1 : 0) + (c2.checked ? 1 : 0);
      cnt.textContent = n + "/2 done";
      ret.classList.add("pulse");
      setTimeout(() => ret.classList.remove("pulse"), 180);
    }
    c1.onchange = sync; c2.onchange = sync; sync();
  </script>
  <fallback>Model output → Server Compiler → Client Runtime → Launch tasks（QA pass、Draft notes）交互架构栈。</fallback>
</sandbox>
```

---

## 14. 沙箱边界与 Daybreak 自动红队（静态 `<svg>` + Play 分步状态机）

```garden compose
<figure frame="none">
  <svg viewBox="0 0 660 220" role="img" aria-label="沙箱边界架构图">
    <defs>
      <pattern id="hatchDoc" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="8" stroke="#3b7ef6" stroke-width="2.5" stroke-opacity="0.45"/>
      </pattern>
      <marker id="gArrDoc" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 1 2 L 8 5 L 1 8" fill="none" stroke="#15997a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      </marker>
    </defs>
    <rect x="8" y="8" width="404" height="202" rx="14" fill="color-mix(in srgb, #3b7ef6 8%, var(--paper, #ffffff))" stroke="#3b7ef6" stroke-width="1.4"/>
    <rect x="394" y="8" width="18" height="202" fill="url(#hatchDoc)"/>
    <line x1="394" y1="8" x2="394" y2="210" stroke="#3b7ef6" stroke-width="1.2"/>
    <text x="24" y="34" font-size="12" letter-spacing="1.2" font-family="ui-monospace,monospace" fill="var(--ink, #171717)">ISOLATED RUNTIME</text>
    <text x="490" y="34" font-size="12" letter-spacing="1.2" font-family="ui-monospace,monospace" fill="var(--muted, #666)">APPLICATION HOST</text>
    <rect x="24" y="56" width="164" height="72" rx="10" fill="var(--paper, #ffffff)" stroke="#3b7ef6" stroke-width="1.3"/>
    <text x="40" y="84" font-size="16" font-weight="600" fill="var(--ink, #171717)">Model-authored JS</text>
    <text x="40" y="108" font-size="13" fill="var(--muted, #666)">Code and local state</text>
    <line x1="194" y1="92" x2="346" y2="92" stroke="#15997a" stroke-width="1.6" marker-start="url(#gArrDoc)"/>
    <text x="270" y="64" text-anchor="middle" font-size="13" fill="var(--ink, #171717)">UI updates and</text>
    <text x="270" y="81" text-anchor="middle" font-size="13" fill="var(--ink, #171717)">allowed actions</text>
    <rect x="348" y="68" width="110" height="44" rx="10" fill="var(--paper, #ffffff)" stroke="#df6aa0" stroke-width="1.6"/>
    <text x="403" y="95" text-anchor="middle" font-size="15" font-weight="600" fill="var(--ink, #171717)">Host bridge</text>
    <line x1="460" y1="92" x2="486" y2="92" stroke="#15997a" stroke-width="1.6" marker-end="url(#gArrDoc)"/>
    <rect x="490" y="48" width="162" height="90" rx="10" fill="var(--paper, #ffffff)" stroke="color-mix(in srgb, var(--ink, #171717) 26%, transparent)" stroke-width="1.2"/>
    <text x="506" y="76" font-size="16" font-weight="600" fill="var(--ink, #171717)">Native app</text>
    <text x="506" y="100" font-size="13" fill="var(--muted, #666)">Applies UI updates</text>
    <text x="506" y="120" font-size="13" fill="var(--muted, #666)">Handles allowed actions</text>
    <path d="M 106 128 L 106 170 Q 106 178 114 178 L 386 178" fill="none" stroke="#8a97a8" stroke-width="1.5" stroke-dasharray="4 4"/>
    <text x="250" y="166" text-anchor="middle" font-size="13" fill="var(--muted, #666)">Direct network request</text>
    <circle cx="394" cy="178" r="10" fill="var(--ink, #171717)"/>
    <text x="394" y="182" text-anchor="middle" font-size="13" font-weight="700" fill="var(--paper, #ffffff)">×</text>
    <text x="426" y="176" font-size="15" font-weight="600" fill="var(--ink, #171717)">Blocked at the boundary</text>
    <text x="426" y="198" font-size="13" fill="var(--muted, #666)">No direct access to external endpoints</text>
  </svg>
</figure>
```

```garden compose #doc-oai-daybreak-loop
caption: 点击 Replay 步进查看 Daybreak 探测、命中蜜罐、自动加固与双路封堵过程。
---
{@body
  const [stage, setStage] = DIL.useState(3);
  const nextStage = stage == 3 ? 1 : stage + 1;
  const stepLabel = stage == 1 ? "01 / ISOLATED RUNTIME · Probing direct fetch" : (stage == 2 ? "02 / HOST BRIDGE · Bypass detected → Auto-fix applied" : "03 / HARDENED · Both routes blocked");
  const directColor = stage == 1 ? "#e05252" : "#8a97a8";
  const bridgeColor = stage == 2 ? "#e05252" : "#15997a";
}
<stack gap={2}>
  <svg viewBox="0 0 660 226" role="img" aria-label="Daybreak 自动红队对抗图">
    <defs>
      <pattern id="hatchDoc2" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="8" stroke="#3b7ef6" stroke-width="2.5" stroke-opacity="0.45"/>
      </pattern>
    </defs>
    <rect x="8" y="8" width="404" height="206" rx="14" fill="color-mix(in srgb, #3b7ef6 8%, var(--paper, #ffffff))" stroke="#3b7ef6" stroke-width="1.4"/>
    <rect x="394" y="8" width="18" height="206" fill="url(#hatchDoc2)"/>
    <text x="24" y="34" font-size="12" letter-spacing="1.2" font-family="ui-monospace,monospace" fill="var(--ink, #171717)">ISOLATED RUNTIME</text>
    <text x="490" y="34" font-size="12" letter-spacing="1.2" font-family="ui-monospace,monospace" fill="var(--muted, #666)">APPLICATION HOST</text>
    <rect x="24" y="54" width="164" height="68" rx="10" fill="var(--paper, #ffffff)" stroke="#3b7ef6" stroke-width="1.3"/>
    <text x="40" y="82" font-size="15" font-weight="600" fill="var(--ink, #171717)">Model-authored JS</text>
    <text x="40" y="104" font-size="12.5" fill="var(--muted, #666)">Code and local state</text>
    <line x1="190" y1="88" x2="346" y2="88" stroke={bridgeColor} stroke-width="1.8"/>
    <rect x="348" y="66" width="110" height="44" rx="10" fill="var(--paper, #ffffff)" stroke="#df6aa0" stroke-width="1.6"/>
    <text x="403" y="93" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink, #171717)">Host bridge</text>
    <line x1="458" y1="88" x2="488" y2="88" stroke={bridgeColor} stroke-width="1.8"/>
    <rect x="490" y="48" width="162" height="78" rx="10" fill="var(--paper, #ffffff)" stroke="color-mix(in srgb, var(--ink, #171717) 26%, transparent)" stroke-width="1.2"/>
    <text x="506" y="74" font-size="15" font-weight="600" fill="var(--ink, #171717)">Native app</text>
    <text x="506" y="96" font-size="12.5" fill="var(--muted, #666)">Applies UI updates</text>
    <text x="506" y="114" font-size="12.5" fill="var(--muted, #666)">Handles allowed actions</text>
    <rect x="490" y="142" width="162" height="62" rx="10" fill={stage == 2 ? "color-mix(in srgb, #e05252 12%, var(--paper, #ffffff))" : "color-mix(in srgb, #3b7ef6 6%, var(--paper, #ffffff))"} stroke={stage == 2 ? "#e05252" : "#88a4cc"} stroke-width="1.3"/>
    <text x="508" y="168" font-size="15" font-weight="600" fill="var(--ink, #171717)">Honeypot</text>
    <text x="508" y="188" font-size="12.5" fill={stage == 2 ? "#c53030" : "var(--muted, #666)"}>{stage == 2 ? "Alert! Exfil caught" : "Listening (0 hits)"}</text>
    <path d="M 106 122 L 106 174 Q 106 182 114 182 L 386 182" fill="none" stroke={directColor} stroke-width="1.7" stroke-dasharray="4 4"/>
    <text x="250" y="170" text-anchor="middle" font-size="12.5" fill={directColor}>Direct network request</text>
    <circle cx="394" cy="182" r="10" fill={stage == 1 ? "#e05252" : "var(--ink, #171717)"}/>
    <text x="394" y="186" text-anchor="middle" font-size="13" font-weight="700" fill="var(--paper, #ffffff)">×</text>
  </svg>
  <stack direction="row" gap={2} align="center" justify="between">
    <caption align="start">Daybreak · {stepLabel}</caption>
    <button onClick={setStage(nextStage)}>Replay</button>
  </stack>
</stack>
```
