# 外部集成

## Giscus 评论

评论默认关闭。`garden init` 和第一次 `make dev` 都会打印下面的步骤。示例值 `owner/repository` 不会被当成已配置；`site.config.yaml` 里留空或仍是示例值时，发布工作流会失败。

1. 准备公开 GitHub 仓库并开启 Discussions。公开源码仓库可以直接用；私有源码要另建一个公开仓库。
2. 安装 [Giscus App](https://giscus.app/zh-CN)，只授权这个仓库。
3. 在 Giscus 页面选择仓库与分类，复制仓库、仓库 ID、分类、分类 ID。
4. 写入根目录 `site.config.yaml`：

```yaml
giscus:
  repo: owner/repository
  repoId: R_xxxxxxxxxx
  category: General
  categoryId: DIC_xxxxxxxxxx
```

确定不开放评论时，写 `giscus: false`。这是明确关闭。

这些值会出现在浏览器里，这是 Giscus 的正常公开配置；不要填入 GitHub PAT 或 OAuth Secret。

同一篇文章从专栏进入和从博文页进入，共用博文路径对应的那一场 Discussion。专栏地址不会另开一份评论。

## Webmentions

1. 用最终公开域名登录 [webmention.io](https://webmention.io/)。
2. 在 `site.config.yaml` 写入 `webmention.domain`，并确保 `url` 是完全一致的公开地址。
3. 发布后运行 `npm run webmentions:send`，或在 GitHub Actions 手动运行 **Send Webmentions** 工作流；它会从 RSS 发现外链并发送 mention。

接收端会自动使用 webmention.io 的公开 API。没有配置时页面会提示待接入，不会伪造数据。

## GoatCounter 访问统计

访问统计默认关闭。不配置就没有这项功能：页面不加载统计脚本，不向任何统计服务发请求，博文页也不显示访问次数。

需要时：

1. 到 [GoatCounter](https://www.goatcounter.com/signup) 注册，记下站点根地址，例如 `https://example.goatcounter.com`。
2. 在 `site.config.yaml` 写入 `goatcounter: https://example.goatcounter.com`。不要带结尾 `/`，也不要写成 `/count`。
3. 在 GoatCounter 站点设置里打开 **Allow adding visitor counts on your website**。打开后，博文页会显示该篇访问次数；专栏页按对应博文路径合并计数。
4. 每天、每篇文章的明细，登录 GoatCounter 后台查看。Garden 管理页不提供统计面板。

GoatCounter 默认统计访问次数：同一个人短时间内反复打开同一篇，通常只算 1 次。公开数字最多大约 4 小时才刷新。

## 跨平台分发

- **X**：后台配置 `X_USER_ACCESS_TOKEN` 后直接请求其发帖 API；令牌必须具备用户写入权限。
- **CSDN、知乎、掘金**：设置 `CSDN_SYNC_WEBHOOK`、`ZHIHU_SYNC_WEBHOOK`、`JUEJIN_SYNC_WEBHOOK`，由你信任的桥接服务完成各平台 OAuth 与格式转换。

后台还提供复制标题、栏目和公开链接的降级路径。平台 API 与权限政策经常变化，因此不承诺绕过人工审核或自动化限制。
