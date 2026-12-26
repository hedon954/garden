# Changelog

## 0.18.3

- 同一篇文章从专栏进入和从博文页进入时，评论和表情共用博文那一份。专栏地址不再另开一份。

## 0.18.2

- 目录里手动点开或收起某一节后，只固定这一节的下一级。更深的小节仍随阅读位置展开或收起。

## 0.18.1

- 专栏配置去掉 `coverAlt` 字段。封面替代文字改由专栏标题生成。
- Mermaid 图右上角增加复制按钮，可选择复制为代码或复制为 PNG。
- 开发服务启动时等待运行锁的时间放宽，避免机器较慢时被提前停掉。

## 0.18.0

- 首页「最近更新」列表会显示文章封面。有封面的条目左侧是缩略图，日期跟在标题右侧并与标题对齐；没有封面的条目也把日期放在标题右侧。

## 0.17.0

- 访问统计改为可选的 GoatCounter。在 `site.config.yaml` 写入 `goatcounter` 后，页面统计访问，博文页显示该篇访问次数；每天的明细在 GoatCounter 后台查看。不写则不加载统计脚本，也不显示次数。
- 站点公开地址、评论、Webmention、管理后台地址和双仓发布目标改写在 `site.config.yaml`，发布时不再要求到 GitHub Actions Variables 里填写。Deploy Key 私钥仍放在 Secret `PAGES_DEPLOY_KEY`。
- 去掉 Plausible 统计和阅读时长上报。已经发出的 0.15.6 发布记录仍保留当时的说明。

## 0.16.3

- Mermaid 升级到 13.0，流程图与状态图改用 ELK 分层与正交圆角连线；博客、Compose `<Diagram />` 与 Typora 插件共用同一套 Garden 纸墨主题（纸底节点 + 浅暖灰分组，兼顾浅色与暗色），加宽中文节点减少生硬折行，并修复 `flowchart BT` / `TD` 长标题子图出现大段空白的上游 ELK 转置问题。
- Mermaid 图比正文栏更宽时向两侧外扩（上限与配图一致，自动避让右侧目录）；旧文里手动写的装饰 `classDef` / `style` 默认剥离以保持全站统一，首行写 `%% garden-keep-style` 可保留。
- Typora 插件接管 ` ```mermaid ` 围栏，直接复用博客同款 Garden 渲染器实现所见即所得，点击预览仍按原生方式展开源码；通过同步接管面板消除 Typora 原生队列竞态，避免部分图表偶发报错或回退为默认配色。
- 修复阅读页 Play 场景水合后列表与选项交互失效的问题。

## 0.16.2

- VS Code / Cursor 的 Garden 侧栏预览改为和博客一样的交互渲染：Play 滑杆和 `<sandbox>` 开关可以在侧栏里直接操作。围栏正文、附件或亮暗主题变了会刷新。
- 提示框标题不再被句末标点拆开。`[!tip] 我这里的解决思路是：` 这类标题会保持连续，不再在最后一个字和冒号之间空出一截。
- Mermaid 按图自己的自然宽度显示，不再被拉满正文栏。字号回到 14px，篇幅明显缩短；比栏宽更宽的图仍会缩小。
- 全屏按钮改到图的右上角，和 PNG 按钮同一位置，不再单独占一行。
- sandbox 开关打开后改用墨色，去掉和纸面风格不符的蓝色。
- 图标列在标题行外包了一层横排时，仍与首行文字对齐。

## 0.16.1

- 全面修复 Compose 与 Play 在 375px 窄屏和手册手机预览框里的布局问题：`<fan>` 箭头居中；4 列对等卡片保持 2×2；键值网格保持两列；堆叠 SVG 居中；静态表格不再挤成一字一行并可横向滚动；分步图去掉被文章样式带进来的多余边距；时序图角色胶囊横排换行；Play 按钮不再把单词拆成两行。
- 加快页面加载和站内跳转：静态 Compose 与 Garden 块改在服务端渲染，读者端不再下载编译器；首页、归档、手册侧栏不再一次性预取十几篇全文，改为悬停或聚焦时只预取当前链接；全文搜索索引延后到页面稳定后再拉，弱网下跳过；读者页 CSS 去掉后台样式和 Tailwind 误扫进的工具类。
- 同文标题跳转支持 Typora 常见写法：`[标题](#4. Claude Code 的工具体系)`、带成对括号的 `schedule()`、以及误写成 `##标题` 的锚点，都会落到页面上真实的标题 `id`。代码块、行内代码、图片和转义方括号保持原样。
- 引擎升级或从本地 `file:` 切回 npm 后，`make dev` 能识别并替换同站旧路径的 Vinext 进程。
- 重写中英文 README，并补上亮暗主题与智能 UI 实机展示图。

## 0.16.0

- 全面升级 `garden compose` 静态原语与排雷：`<table>` 默认改为无竖线横分隔线的清爽表格（`variant="clean"`，保留 `variant="grid"`）；`<icon>` 支持 `color`；修复 `<row>` 短文本竖向挤折与标点邻接加粗（如 `**¥3680**`）；显式 `width` 的 `<svg>` 自动行内尺寸；`<grid>` 内的图廊自动紧凑对齐；最大嵌套深度提升到 16 层；`<html>` 安全岛自动剥离缩进，不再误判为代码块。
- 升级 Play 编译器与表达层：修复内容岛 `$&` 占位符泄漏与 `{#if}`/`{#each}` 内直接承载 `<html>`/`<svg>` 岛；`<Pie>` 改走纯 AST 求值；表达式白名单新增 `duration`（`mm:ss` / `h:mm:ss`）以及 `.map`/`.filter`/`.find`/`.slice`/`.toFixed` 等安全纯方法与单表达式箭头函数；`<choice>` / `<stat>` 的 `label` 改为可选；`<slider>` 新增 `ticks` 刻度条；`<chart>` 新增 `selected` 双圈高亮；Play 组件的 `color` / `backgroundColor` 支持动态表达式。
- 将 `<sandbox>` 升级为一等离线交互画布：支持多行 `<template>` / `<style>` / `<script>` / `<fallback>`（兼容旧单行属性），内置 `preset="editorial"` 透明纸面语义基座（单层贴边外框、相对色阶功能区、亮暗同步与窄屏自动堆叠），双向自适应高度更稳定，单页多沙箱自动按视口懒加载，`<fallback>` 摘要纳入静态快照与搜索索引；同步提供 VS Code / Cursor 片段与重编编辑器预览产物。
- 新增托管技能 `gpt-picture-to-garden`（中英文模板同步纳入 `garden skill` 与站点 `AGENTS.md`），系统规范 ChatGPT 截图与交互卡片向 Garden Compose 的三档分流与对照验收流程。
- 用户手册「智能 UI」新增两篇完整实景合集：**OpenAI Intelligent UI 全部 14 组示例**与**上下文工程 11 组交互实例**（纯 Garden Compose 实现），并同步更新底层原理、AI 协作、组件规格与提示词目录。
- 统一编辑器预览渲染与样式层叠，并修复 Typora 插件与 Mermaid 对齐：Typora 与 Obsidian 改为复用 `editors/shared/preview.tsx`（与真实博客和 VS Code 共用同一套 `<GardenBlock>` 渲染管线）；修正 `scripts/editor-preview-css.mjs` 样式顺序（`tokens` → `:where(.garden-ui-preview)` 零权重 `a2.css` → `ui.css` → `compose.css`）及暗色选择器映射，消除编辑器内 `<p>` 被撑出 22px 间距与标题错位的问题；Typora 端补齐 `#id` 围栏渲染接管、默认仅展示预览图示、中间区点击展开与顶部独立微栏「源码 / 收起源码」按钮，彻底去除展开收起的多余空白。
- 没有图题的 Compose 图仍把 PNG 按钮放在右上角，但层级低于图示内容；偶发重叠时文字和图画在按钮上面，不再挡住图。
- 来源胶囊改为与前后文字垂直居中，不再偏上。

## 0.15.9

- 只有带外框的 Compose 图才显示 PNG 按钮。`frame="none"` 的图贴着正文排，不再在角落挂一个按钮。

## 0.15.8

- 链接卡去掉站点名右侧的外链箭头。
- 阅读进度改到导航栏正中，并与正文列对齐。宽屏是点状轨道和百分比；窄屏是细进度环，中间是数字。字数和预计阅读时间不再显示在这条进度上。
- Compose 图导出的 PNG 只包含图示本身，不带卡片外框。内嵌文件卡不再提供 PNG 按钮。
- 依赖升到 Next.js 16.4.6、marked 18.3.0、image-size 2.2.0。

## 0.15.7

- 文章目录的阅读进度改到窗口下三分之一，正文底边越过这条线才到 100%。进度改成字距轨道，下面写成「约 xxx 字 | 约 N 分钟阅读」。

## 0.15.6

- 专栏页的 canonical 改成对应博文地址，博文输出 BlogPosting 结构化数据，避免同一篇被当成两个原文。
- 文章目录底部给出阅读进度和预计时长，按每 400 字约 1 分钟估算。
- 每张 garden compose 图可以导出为 PNG。
- 设置了 `ANALYTICS_DOMAIN` 之后，页面可见期间会向 Plausible 发送 `reading-time` 秒数；没配则不发统计请求。

## 0.15.5

- Compose 里的 `<svg>` 可以跟着 Play 滑杆实时重绘。同页多张图的箭头、裁剪 ID 会自动隔离；用 `var(--ink)`、`var(--paper)` 和 `color-mix(...)` 配色即可同时适配亮色和暗色。
- 静态标签改为按标签收紧属性，未知属性会直接报错，不再悄悄丢掉。`<card>` 里 `<svg>` 写在标题前面时按原顺序渲染；Play 的 `{@body}` 支持多条语句，`{:else if}` 只会走其中一个分支。
- 安全 SVG 岛补上 `<mask>`、`<symbol>`、`<textPath>`，并规范 `xlink`。
- 重写 garden-compose 技能：弱模型按骨架就能画出滑动窗口、内存指针、环形缓冲、状态机弧线和纵轴时间轨。
- 用户手册智能 UI 页放上这五类几何示意图的真实渲染，并重写写法说明。

## 0.15.4

- 暗色下，Compose 里不透明的浅色字面底不再把浅色正文墨水铺上去。没写字色时，hex、rgb/hsl 和命名色会配上对比前景；半透明、`transparent`、`var()` 和 `color-mix()` 仍跟主题。
- 说明图要同时属于亮色和暗色时，用 `background` token，或在 HTML 里把色相混进 `var(--paper)` 和 `var(--ink)`。技能和 `garden ui prompt` 已按这个约定改写。

## 0.15.3

- 文章附件默认放在 `content/assets/`，目录与 `content/posts/` 对齐。`<file>` 只写文件名时，会到这篇稿自己的附件目录里找，复制附件时也走同一套规则。
- 文章图和 Typora 缩放图共用一套图卡，外框收成图片宽度。窄于 1200px 时，文章目录改为底部抽屉。
- `make new` 会带上 `cover: ""`。封面留空时不查找文件，也不渲染封面。
- VS Code 和 Typora 可以预览 `garden compose`。Typora 里点预览中的图片或方框，源码会出现在预览上方。
- `make dev` 会清掉失效的启动锁。已经确认是本机 Garden 预览时，会先停掉再开一个新的。首页编译完成后再给出预览地址。
- Markdown 预览顶栏可以复制原文。
- `garden sync` 会同步 `Makefile`、`AGENTS.md`、锁文件检查、引擎升级、封面压缩脚本，以及 `.agents/skills/`。缺的直接补上。和某个旧版完全一样就换成新版。对不上任何一版才留在原地。每次同步都打印覆盖、新增、冲突三份清单，空的写「（空）」。有冲突时只给一份带背景的合并提示。
- 站点可以用 `make engine` 从官方 npm 升级 `hd-garden`。只有工作区里全是引擎相关文件时才会提交并推送。
- `make cover` 用文件选择器选择图片和博文，压成不足 300KB 的 JPEG 封面并写上 `cover`。`make new`、`make cover`、`make embed` 可以直接运行，缺的项再问；`make new` 直接回车就用括号里的缺省值。
- 同步结束时会说明已经根据 `content/` 更新了站点索引、搜索、RSS 和站点地图。
- 手册里的附件仍复制到 `public/media/` 下。相对路径带 `..` 时不再写到 Pages 产物的源码路径上，手册站可以正常构建。

## 0.15.2

- 新增站内跳转即时反馈与弱网兜底：点击任意站内链接后立即在被点项展示加载态，随后出现顶部 `2px` 进度条与正文柔和过渡；移动端手册抽屉保持展示当前加载项直至目标页就绪再自动收起。
- 网络较慢（超过 3.5 秒）或断网时在底部给出轻量状态提示，支持一键「改用整页打开」「重试」或「留在本页」，避免用户误以为点击无效。
- 优化用户手册体验：将「AI 协作」扩展为由简到繁的 8 个真实样例（默认保留外边框，并补充自由组合 HTML 与 Markdown 块示例），去掉本章目录时间线序号，并修复侧栏展开状态的 lint 报错。
- 在仓库 `AGENTS.md` 中补全打 tag 发版前的本地核对清单。

## 0.15.1

- 用户手册改成独立文档站，发布到 `https://hedon.top/garden/`。博客构建不再带上手册，两边的搜索也不再混在一起。
- 中文手册按使用指南、框架设计、内置组件、常用脚本、扩展插件重写。21 种图示改成真实组件，放在侧栏「智能 UI」下面，可以收起。
- 文档里的 Web 预览用正文阅读列，移动端用 375px 手机框。Compose 在窄容器里按组件自己的宽度重排，不再只看浏览器窗口。
- 修了荧光笔划线被拆成横向滚动盒的问题。标题里的行内代码改为跟标题一样大。
- 仓库根目录增加 `AGENTS.md`，告诉编码代理改哪类问题该打开哪个文件、跑哪条命令。
- GitHub Release 改为使用这里的中文发布报告。报告为空或没有中文时，发布会失败。比较链接加在报告最后。

## 0.14.13

- Make `file:../garden` and npm `hd-garden` share one Vinext overlay: runtime now links `ui/` (and `scripts/`, `docs/`), Vite `server.fs.allow` includes the engine package, and `?raw` title runtimes load in both layouts.
- Pin the Vite cache under `.garden/runtime/.vite` (next to the overlay `node_modules`), prebundle known markdown/react deps, ignore media/test/editor trees, recycle workerd children on `garden dev` replacement, and skip link-asset fetches when no Markdown changed.
- Keep list routes on metadata-only `generated-content.ts`; post and handbook bodies live in separate modules so the homepage does not parse every article. A later `garden sync` / Vite start rewrites the body modules even when an older `generated-content.ts` is already on disk.
- Default `garden dev` to Node RSC preview; pass `--worker` for the Cloudflare workerd path used by Admin.
- Render single-line YouTube and Bilibili links as in-article players, and print a canonical URL from `make embed` for pasting.
- Vertically align Compose row icons with the first line of text.
- Ship matching Garden 0.14.13 Cursor / VS Code VSIX and Typora ZIP.

## 0.14.12

This is an editor release. Garden’s rendering engine and authoring format are unchanged.

- In Typora, `/garden` lists recognizable graphic types with a short use-case and a schematic, plus Other when no built-in type fits and the author needs to combine text and graphics freely.
- Choosing an item replaces the typed `/garden` query with a unified `garden compose` block that already holds the recommended prompt; authors do not copy a snippet or learn a new fence language.
- When the caret is near the bottom of the window, the list opens upward, keeps a readable width inside the viewport, and scrolls inside the menu.
- Enter on the `/garden` command hint completes `/garden` and immediately shows the diagram list, so the next choice can insert the compose block. IME confirmation, Tab, click and cancel stay on their existing paths.
- Ship matching Garden 0.14.12 Cursor / VS Code VSIX and Typora ZIP.

## 0.14.8

- Keep closing punctuation with inline math, and contain long inline formulas in local scroll viewports without widening the article.
- Fit complete featured article titles to one line above a readable, summary-relative font-size floor; wrap only when the minimum is reached, without splitting or truncating titles.
- Follow the current reading ancestry in the contents outline, with explicit expand-all/manual overrides, clear heading hierarchy, compact 40px mobile rows and the persistent 44px header entry.
- Use actual scrollbar-adjusted viewports, wait for client hydration before mutating neutral fixtures, bound test concurrency, and keep neutral contents regressions independent of optional live Webmention services, and ship matching Garden 0.14.8 Cursor / VS Code VSIX and Typora ZIP.

## 0.14.7

- Remove the Thoughts content feature end to end: public routes, navigation, discovery/feed/search integration, schemas, configuration, templates, author guidance and Admin management. Removed routes return 404, without compatibility redirects. Ordinary articles, book notes and Compose notes remain supported; historical Git records are not rewritten.
- Align the bundled Admin with current unified Compose contracts: include all ten model recipes, evaluate parsed native/interactive components, preserve manuscript bytes when changing pinned state, distinguish same-name attachments from articles and retain separate paths for identical-source book notes.
- Restore dynamic authenticated draft routes, share Markdown/HTML media rewriting with publication, constrain preview data paths, support authenticated audio/video assets and load the documented local Admin environment file.
- Ship matching Garden 0.14.7 Cursor / VS Code VSIX and Typora ZIP. Author skill sources and the 0.14.6 persistent mobile contents behavior are unchanged.

Validation: 750 automated tests, 736 passed and 14 skipped; complete authenticated Admin UI interaction has not been verified. The author will validate that workflow after publication. Existing TypeScript diagnostics remain a baseline, not a clean typecheck claim. Admin body preview is not a replacement for the full site/attachment build, and publishing npm alone does not deploy a separately hosted Admin service.

## 0.14.6

- Restore mobile contents access throughout long articles using one 44px control in the existing sticky site header, without floating over prose or duplicating the article-start entry.
- Preserve chapter selection, current-section visibility, destination focus, Escape/Tab navigation, no-JavaScript links and safe-area spacing; retain desktop sticky contents and independent fullscreen Escape behavior.
- Add full-theme long-reading regressions at 300/344/375/430 CSS pixels, header-breakpoint and desktop widths, including normal client navigation, middle/end access, chapter jumps, keyboard interaction and no-JavaScript operation.
- Ship matching Garden 0.14.6 Cursor / VS Code VSIX and Typora ZIP. Compose behavior, author skills, article content and site configuration are unchanged.

## 0.14.5

The first npm release of this rendering and authoring-quality batch. The immutable `v0.14.4` tag remains at its original commit and was not published to npm: its Linux browser gate incorrectly compared content width with the outer window instead of the actual scrollbar-adjusted viewport. This release corrects that assertion, adds reserved-scrollbar coverage on overlay-scrollbar hosts, and retains strict page-overflow and interaction checks.

- Keep explicit row justification independent of cross-axis alignment, and size title/badge leaves to their content instead of forcing full-width rows.
- Prioritize usable article width, remove duplicate host padding, wrap long site names naturally, and keep mobile contents navigation out of the reading area. Do not shrink prose to fit.
- Mount isolated sandboxes only with their complete prepared document, preserving normal client Links, re-entry, history and direct-link interaction without reloads, polling, or relaxed sandbox permissions.
- Keep default backgrounds transparent while retaining intentional borders and explicit fills; fullscreen uses an independent readable paper surface.
- Keep pie legends and original values in normal flow so wrapped labels cannot overlap captions. Reuse measured straight, elbow and dashed connector recipes with readable, keyboard-scrollable local spatial canvases; no automatic graph layout or obstacle avoidance is claimed.
- Ship equivalent concise Chinese/English author routes, source-derived component guidance, and final exported HTML/CSS/JS/asset validation with real full-theme navigation, no-JavaScript, narrow-viewport and resize regressions.
- Ship matching Garden 0.14.5 VS Code / Cursor VSIX and Typora ZIP in both npm and GitHub Release assets, with shared runtime/CSS and complete author-reference integrity checks.

## 0.14.3

- Route author effects to recommended Compose layouts, with demand-loaded recipes, internal geometry constraints, frame-layer guidance and safe whole-fence micro-edits.
- Prefer mobile reading tasks before local decoration: responsive short flows, vertical long sequences, real prose lists, icon rails and equal cards, preserving original source content.
- Add opt-in structural layout lint using the authoritative parser, including responsive top-level flow guards without banning local icon/title rows; default checks remain compatible.
- Separate parser, source-fidelity, browser geometry and whole-scene reading evidence. Multi-line centered icon/title chips remain browser-verified candidates, not a guarantee of mobile optical alignment.
- Ship the matching Garden 0.14.3 VS Code / Cursor VSIX with the existing Garden brand icon; no runtime component API or Marketplace publication changes.

## 0.14.2

- Allow omitted, null, empty and whitespace-only post descriptions; omit empty article decks, archive summaries and draft-preview paragraphs without fabricating a body excerpt. Keep invalid description types as preflight errors.
- Keep the Garden VS Code / Cursor extension version and lockfile synchronized with Garden releases, validate release tags and package versions, and ship the matching VSIX inside the npm package (not a Marketplace publication).
- Reuse Garden’s existing brand icon from `public/apple-touch-icon.png` in the extension, with byte-for-byte packaging checks and no separate generated logo.
- Fix the Compose editor preview options TypeScript error and retain strict structural preflight and bilingual handbook diagnostics with optional descriptions.

## 0.14.1

The first published release of the 0.14 Compose unification batch. The immutable `v0.14.0` tag was not published to npm because its CI tests failed.

- Make browser release gates wait for real hydration and isolated sandbox readiness with bounded timeouts, retaining all behavior assertions.
- Build the standalone preview into test-owned output so browser tests also pass on a clean checkout without prebuilt local artifacts.

### Breaking

- Make `garden compose` the single author entry for static content and Play: migrate shipped examples and remove deprecated named fences, PascalCase author compatibility, obsolete adapters and catalog guidance. Existing sites must migrate old author syntax before upgrading.

### Added

- Compose semantic scenes for resources, metrics, timelines, relationships, choices, icon lists, charts, files and comparisons, including isolated sandbox and Play rendering.
- Shared Markdown and safe HTML content, article-inherited typography, explicit frameless layouts, source-derived rendering references and a unified bilingual Compose skill kit with visual-selection and composition recipes.
- VS Code / Cursor Garden block folding commands and native Markdown gutter folding.
- Strict draft and published-content preflight, concise actionable diagnostics, and `make check diff` for changed documents.

### Fixed

- Preserve literal code and comparison text, semantic source metadata, file validation and export behavior across Compose rendering paths.
- Keep shared article rendering browser-safe, avoiding the PostCSS default-export preview failure; align list spacing and heading hierarchy with article prose.
- Refresh link metadata incrementally during development, preserve usable caches on failures, and store generated metadata in ignored Garden caches reusable by deployment.

## 0.13.3

- Safely replace a verified same-runtime Vinext dev process on repeated `garden dev`; serialize concurrent starts and refuse unproven process ownership instead of killing arbitrary port owners.
- Watch Markdown creation/change/deletion, invalidate generated imports before browser reload, and preserve last-good preview assets through invalid saves. Avoid rewriting unchanged generated output.
- Render body headings and desktop/mobile TOC literally, without automatic numbering or extracting author-written numbers; preserve existing heading anchors and inline markup.
- Require double tildes for strikethrough: ranges such as `4~6` and `7~8` stay literal while `~~text~~` remains supported.

## 0.13.2

- `garden dev` previews drafts and future scheduled posts by default; explicit `CONTENT_INCLUDE_DRAFTS=0` opts out. Initial sync and watcher inherit the setting; production commands remain draft-safe by default.
- New-site templates and authoring instructions document plain `make dev`; regression tests cover preview-to-public regeneration.

## 0.13.1

### Fixed

- Handbook reference sidebar: pages that share a `COMPONENT_BADGE` (compose + compose-icons) keep the code pill and append the `navTitle` remainder after a separator (` 图标` / ` icons`), so ZH/EN no longer show two identical `compose` entries.
- Sidebar labels prefer authored `navTitle` (ZH and EN).
- Official chart-example links on the compose reference pages use `#ui-compose-chart-active-hours` (play root DOM id prefix `ui-`), matching `ui/react/index.tsx`.

## 0.13.0

### Added

- Chart foundation for play/DIL: `palette` (`series`|`categorical`), `yStep`, `overflow` (`expand`|`clip`), `legend` (`auto`|`show`|`hide`), `legendPosition` (`top`|`bottom`).
- Series colors bind Claude `--gui-info` / `--gui-cat-*` (not paper `--blue`).
- Block header `frame: none` for frameless chart hosts; stack `justify="between"` for title/badge rows.
- Official compose handbook examples (ZH/EN): static active-hours eight bars + interactive fusion weights (default 45%).
- Prompt/catalog props document `palette`, `yStep`, `overflow`, `legend`, `legendPosition`.

### Fixed

- Chart bars no longer paint near-black from Claude paper `--blue`.
- Axis ticks honor explicit `yStep`; domain expansion vs clip via `overflow`.
- Single-series legend authorable with `legend="show"`.

## 0.12.1

Author-facing surfaces catch up to the 0.12 compose DIL engine. `garden ui prompt` now injects a generated compose catalog (lowercase tags + tokens + icon count) beside the interactive PascalCase reference; rules and the compose recipe stop forbidding `{@body}` and document play on the same fence. `garden-ui` skills (ZH/EN), CLI fix-prompt locale, and `garden-blocks` no longer tell authors to fill YAML trees for compose. VS Code / Typora editor packages rebuild at `0.1.1` so shipped `editors/dist` matches. Publish as `hd-garden@0.12.1`.

## 0.12.0

`garden compose` DIL rewrite: Markdown leaves plus lowercase catalog tags (`row` / `box` / `icon` / `text` / …), Claude paper tokens, and ~690 Lucide icons. Handbook usage stays short; reference pages list all tags in groups and icons as a searchable glyph grid. Compare scenes (including 近四日 / 最近 7 天 push frequency) stretch day chips across the full banner; phrasing leaves keep footnote markers like `* 假设…`. Publish as `hd-garden@0.12.0`. Independent sites bump `hd-garden` (for example garden-blog) after the npm tag lands.

## 0.11.0

`garden compose` is an explanation diagram: a YAML tree of cards, arrows, badges, and notes, rendered to static HTML at build time. The fence starts as one sentence and stays `garden compose` after compile. Light and dark both use the existing theme tokens, and a narrow screen stacks the diagram into one column. Clicking a step shows its note without a runtime. Compose now compiles Markdown leaves and catalog tags into one static tree, the same split ChatGPT uses for DIL, without streaming or a script sandbox. The handbook still teaches the idea sentence, then shows the seven capability diagrams. The diagram frame uses the page paper color. The `garden figure` component is gone: fences, the renderer, the picker, and the handbook page. Publish as `hd-garden@0.11.0`. Independent sites bump `hd-garden` (for example garden-blog) after the npm tag lands.

## 0.10.4

Ship the VS Code / Cursor and Typora Intelligent UI plugins inside `hd-garden`. `garden init` and the first `garden sync` copy them into `.garden/editors/` and, on a TTY, ask before installing. `garden editors install` (`--vscode`, `--typora`, `--yes`) installs them later. In Typora, `/` offers `/garden`, then a thumbnail picker. Insert paths paste a plain `garden` brief for the `garden-ui` skill.

0.10.3 is already published from main. That release is the Excalidraw inline SVG work below, not this plugin kit.

## 0.10.3

Markdown images that point at `.excalidraw` export one light flat SVG with a transparent canvas. The build inlines that SVG in the article so the figure text can be selected. Readers do not load Excalidraw.

## 0.10.2

Same-site and external jump links share one link-card pipeline (bare URL paragraphs and `{card}`). Build marks standalone jump URLs as cards and follows HTML meta refresh when fetching OG. Pathname `/og.png` is never used as a card cover. Blog/column pages without a cover use twitter `summary` and omit the brand `/og.png` fallback. Site `public/og.png` refreshed (1200×630) with updated layout/handbook OG alt.

## 0.10.1

List pages share one PageIntro (eyebrow, title, deck). Primary nav drops 标签; `/tags/` stays. Blog and column articles share PostReadingView: classic title, 约N字 meta, and the v0.10.0 sticky TOC. A column article adds a desktop SeriesEdgeNav of that column only.

## 0.10.0

Restore the pre-bookshelf engine. The source tree matches tag [`v0.8.4`](https://github.com/hedon954/garden/releases/tag/v0.8.4) (commit `41964cba`), except this version and this note. This is not a republish of 0.8.4.

The bookshelf added in 0.9.0–0.9.4 is removed: `/bookshelf` routes, shelf components, catalog and demo data, navigation entries, handbook sections, sample notes and covers, and bookshelf tests.
