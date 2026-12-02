# Workflow · 扫描、单块写回与校验

所有命令从**站点根目录**运行：

```sh
# 1. 扫描：获取目标行号/稳定 id、原完整围栏 base hash 与原文
node .agents/skills/garden-compose/scripts/scan.mjs content/posts/post.md

# 2. 将完整候选围栏写入临时文件（例如 /tmp/replacement.md）

# 3. 带原 base hash 单块写回（有稳定 id 用 --id ID 替代 --at TARGET_LINE）
node .agents/skills/garden-compose/scripts/apply.mjs content/posts/post.md \
  --at TARGET_LINE --base HASH --file /tmp/replacement.md

# 4. 权威校验
node .agents/skills/garden-compose/scripts/check.mjs content/posts/post.md
```

## 关键规则

- **`--base` 保护**：`--base` 必须传 `scan.mjs` 给出的原完整围栏 hash（不是 `intentHash`）；发生冲突时重新 `scan`，严禁绕过保护或整篇手工覆写。
- **首次插入 vs 替换已有块**：原文还在普通 Markdown 中时，先在授权位置插入含原文和效果需求的 `garden compose` 意图块，再走 `scan → apply → check`；绝不重复保留两份原文。
- **退出码含义**：`check.mjs` 退出 `1` 表示存在语法/语义错误或未编译意图（草稿 `draft: true` 同样受检）。退出 `0` 仅证明结构与安全通过，不等于视觉验收。
- **局部微调**：改间距调 `gap`/`padding`，去外框改最外层 `<figure frame="none">`，改字号只调文字叶子 `size`；不要为一次样式微调更换组件家族或清空 `<intent>`。

## 可选：结构约束快检（`lint-layout.mjs`）

对 `icon-rail`、`equal-cards` 或 `flow-row` 路线，可把内部约束卡写到临时 JSON（非作者语法）：

```json
{"at":90,"base":"扫描所得完整围栏hash","layout":"icon-rail","units":3,"outerFrame":"none","mobile":{"readingMode":"scan-list","reflow":true}}
```

运行：
```sh
node .agents/skills/garden-compose/scripts/lint-layout.mjs content/posts/post.md --constraints .garden/layout.json
```
返回 `1` 为结构违背，返回 `2` 为输入参数错误；风险提示不会阻断退出码。

## 静态构建与浏览器验收门

- `STATIC_EXPORT=1 garden build` 会自动校验导出产物，`garden verify --rendered` 可独立复检 HTML/CSS/JS 与导航 payload 完整性。
- 涉及样式、`<svg>` 或交互（Play / `<sandbox>`）时，必须在完整主题下用真实浏览器同时验证亮/暗模式与桌面/窄屏；`<sandbox>` 还需验证首页 Link 进入、返回再进、后退/前进与直接链接。没有浏览器证据时明确标注**未验证**。
