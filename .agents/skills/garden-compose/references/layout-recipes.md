# Layout Recipes · 常用静态布局配方

按需只读与目标路线匹配的小节；所有布局先按 `references/mobile-contract.md` 确认移动端可读性。

## 横向等宽卡片（`equal-cards`）

- 适用于 2–6 个**独立并列类别**（超过 6 项分多行）；有共同对比维度才用 `compare`。
- 用 `<grid cols={N} gap={3}>` + 直接 `<card padding={3} radius="md" border="subtle" background="transparent">`；窄屏（`<= 560px` 容器 / `<= 800px` 视口）自动收为单列。若希望按最小宽度自动折行，用 `<columns min={220} gap={3}>`。
- 默认透明底 + 细边框保留分组；不删改原文凑等高，不强行加图标。

```garden compose
<intent>
- **人员**：解决的是团队到底需要哪几类人，各自管什么、不管什么，他们如何进行合作。
- **流程**：从冒出一个点子到软件上线，先迈左脚还是先迈右脚，怎么用最低成本试错。
- **产品**：一款真正的好产品本身长什么样，有哪些绝不能碰的死穴。
使用 garden compose 来呈现横向等宽卡片。
</intent>
<figure frame="none">
<grid cols={3} gap={3}>
  <card padding={3} radius="md" border="subtle" background="transparent">
    <title>人员</title>
    <text>解决的是团队到底需要哪几类人，各自管什么、不管什么，他们如何进行合作。</text>
  </card>
  <card padding={3} radius="md" border="subtle" background="transparent">
    <title>流程</title>
    <text>从冒出一个点子到软件上线，先迈左脚还是先迈右脚，怎么用最低成本试错。</text>
  </card>
  <card padding={3} radius="md" border="subtle" background="transparent">
    <title>产品</title>
    <text>一款真正的好产品本身长什么样，有哪些绝不能碰的死穴。</text>
  </card>
</grid>
</figure>
```

## 图标窄栏 + 共用右栏的纵向条目

适用于多个独立主题各有标题和一到多段正文，用图标辅助扫读、细线分隔单元（不是流程，不加箭头）。
结构：`stack → row(wrap="nowrap") → icon + group(标题 + 全部正文段落/列表)`，`<divider/>` 放在两条 `<row>` 之间。

```garden compose
<intent>语法示意：固定图标列，共用右侧文字列。</intent>
<figure frame="none">
<stack gap={3}>
  <row wrap="nowrap" gap={3}>
    <icon name="book-open" size="xl"/>
    <group gap={3}>
      <text>**原文标题甲**</text>
      <text>原文第一段。</text>
      <text>原文第二段。</text>
    </group>
  </row>
  <divider/>
  <row wrap="nowrap" gap={3}>
    <icon name="message-circle" size="xl"/>
    <group gap={3}>
      <text>**原文标题乙**</text>
      <text>原文正文。</text>
    </group>
  </row>
</stack>
</figure>
```

标题用 `<text>**标题**</text>` 保持与正文同字号；需要更大层级再用 `<title>`。右侧要嵌真实无序/有序列表时，在 `<group>` 内放 `<markdown>` 岛，不用 `•` 拼假列表。

## 流程链（`flow-row` / `flow-stack`）

- 仅原文有明确顺序时加箭头。
- **短阶段横向**（`flow-row`）：`<row>`（保持默认 `wrap`）+ 节点 + `<arrow dir="right"/>`。窄屏自动转纵排且右箭头自动转向下；**严禁加 `wrap="nowrap"`**。
- **长阶段或明确纵向**（`flow-stack`）：`<stack>` + 节点 + `<arrow dir="down"/>`。

## 原文指标（`metric`）与标题徽标（`title + badge`）

- **原文指标**：原文有真实数值 + 单位 + 说明时用 `<metric>`；绝不为纯文字类别编造数字。
- **标题 + 右侧徽标**：`<row align="center" justify="between" wrap="nowrap"><title align="start">标题</title><badge>标签</badge></row>`。`between` 控制两端分布且让标题保持内容宽；`nowrap` 只作用于这一局部行。

## 局部居中图标贴标题（`centered-chip`，候选）

适用于局部小标题居中（不把长正文整段居中）：`<stack align="center">` 内放 `<card frame="text" padding={0}><row align="center" gap={0} wrap="nowrap"><icon inline .../><text>标题</text></row></card>`，下方独立 `<text align="start">` 放正文。需在浏览器检查窄屏换行与图标间距。

## 实测 DOM 连线（`sandbox` + `measured-connectors.js`）

当原生 `relations/entity/edge` 不满足自由节点拓扑且不能用静态 `<svg>` 表达时，在 Play `<sandbox>` 中引入 `references/measured-connectors.js`：
- 节点留在 HTML（设唯一 `data-node`），根容器设 `position: relative`，调用 `mountMeasuredConnectors(root, [{from:'a', to:'b', route:'elbow', dashed:true}])`。
- 支持实测直线、轴对齐肘线（`route:'elbow'`）与虚线（`dashed:true`），自动响应 `ResizeObserver` 与字体加载；不提供自动避障、边标签、箭头或拖拽。
- 必须保留可读节点最小宽度（空间拓扑用 `max-width: 100%; overflow-x: auto` 局部横滚，不缩字挤碎词），并在桌面与窄屏浏览器实测端点与交叉情况。
