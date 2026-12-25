# Garden 文档

## 我现在想做什么？

| 目标 | 文档 |
| --- | --- |
| 从零创建并发布博客 | [从零开始](quick-start.md) |
| 写博文、加封面、草稿、置顶或专栏 | [内容编写](content-authoring.md) |
| 设计可交互图表（附件目录 + HTML） | [可交互组件](interactive-blog-components.md) · [原语示例](widget-kind-examples.md) · [KV 呈现调研](kv-caching-presentation.md) · [图表 skill](../.agents/skills/garden-compose/SKILL.md) |
| 用一段自然语言让 AI 编译出可交互组件；编辑器插件与后台工作台 | [Intelligent UI 写作层](intelligent-ui.md) · [组件规格](intelligent-ui-components.md) |
| 把 ChatGPT 截图或交互卡转成 Compose | [图转 Compose skill](../.agents/skills/gpt-picture-to-garden/SKILL.md) |
| 审查一篇博文 | [审查 skill](../.agents/skills/garden-post-review/SKILL.md) |
| 改站点名称和页面标题 | [站点配置](site-configuration.md) |
| 用 GitHub Pages 或自定义域名发布 | [部署公开博客](github-pages.md) |
| 开启评论、Webmentions、访问统计或内容分发 | [外部集成](integrations.md) |
| 部署管理后台 | [独立管理后台](admin-service.md) |

## 想了解系统细节

以下内容不影响第一次写文章和发布：

| 文档 | 用途 |
| --- | --- |
| [功能特性](features.md) | 支持范围与能力边界 |
| [技术架构](architecture.md) | 模块边界、构建流程和安全模型 |
| [系统实现](system-implementation.md) | 内容编译、渲染、静态导出、OAuth 与 Git 写入 |
| [维护、故障排查与安全](operations.md) | 验证、常见错误、升级与密钥管理 |
