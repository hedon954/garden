# Sandbox Editorial · 一等交互画布写法

当需求超出静态布局与简单参数联动（如：行内移出/恢复按钮、动态测量 DOM 画曲线箭头、下拉任务过滤规则、点击商品卡实时预览 JSON Payload、三栏事件合并模拟器或循环播放动画），直接在 `garden compose` 围栏中使用多行 `<sandbox preset="editorial">`。

## 标准多行骨架

````markdown
```garden compose #demo-panel
caption: 点击开关观察两个区域的联动变化。
frame: none
---
<sandbox title="交互演示面板" preset="editorial">
  <template>
    <div class="panel">
      <div class="head">
        <div class="head-l">
          <span class="tag teal">场景</span>
          <span class="title">标题</span>
        </div>
        <button class="sw" id="sw" role="switch" aria-checked="false">
          <span class="sw-track"></span><span>开启同步</span>
        </button>
      </div>
      <div class="split">
        <div class="sec">主画布（透明透出 --paper）</div>
        <div class="sec side">次级分区（自动贴边浅色 --zone）</div>
      </div>
    </div>
  </template>
  <style>
    /* 仅补充当前画布独有样式，基础卡片/开关/标签已由 preset="editorial" 提供 */
  </style>
  <script>
    const sw = document.getElementById("sw");
    sw.onclick = () => sw.setAttribute("aria-checked", String(sw.getAttribute("aria-checked") !== "true"));
  </script>
  <fallback>
    开启同步前后左右两栏状态的简明文字说明（供站内全文搜索、RSS 与第三方平台分发）。
  </fallback>
</sandbox>
```
````

## `preset="editorial"` 内置语义令牌与基础类

- **颜色令牌（自动适配亮 / 暗主题）**：
  - 主面：`var(--paper)`、`var(--ink)`、`var(--muted)`、`var(--rule)`、`var(--bd)`、`var(--bd-soft)`、`var(--bubble)`
  - 三组语义色：`--teal` / `--teal-bg` / `--teal-bd`（正确/入选/用户端）、`--purp` / `--purp-bg` / `--purp-bd`（Agent/系统/记忆）、`--warn` / `--warn-bg` / `--warn-bd`（冲突/排除/误用）
  - 贴边分区底色：`--zone`（3.2% ink 混入 `--paper`）、`--zone-soft`、`--zone-purp`、`--zone-teal`、`--zone-warn`
- **布局与控件类**：`.panel`（单层外框）、`.card`、`.head` / `.head-l`、`.sec`、`.foot`、`.split` + `.side`（窄屏自动叠放）、`.grid2` / `.grid3`、`.row`、`.tag`（`.teal`/`.purp`/`.warn`/`.gray`）、`.bubble-wrap` / `.bubble`、`.sw` / `.sw-track`、`.list-box` / `.list-row`、`.btn`（`.teal`/`.pill`/`.active-teal`/`.active-purp`）、`.seg`、`.sel`、`.json`。
- **安全与性能边界**：完全离线隔离（`sandbox="allow-scripts"` + `default-src 'none'`，禁止加载外部脚本/图片/样式）；视口外自动 `IntersectionObserver` 懒挂载；自动随 DOM 尺寸变化回传高度；上限 `html ≤ 24KB`、`css ≤ 12KB`、`js ≤ 16KB`、`fallback ≤ 4KB`。
