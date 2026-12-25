# 独立管理后台

`/admin` 是需要服务器能力的独立服务，不能部署到 GitHub Pages。它通过 GitHub OAuth 识别作者，并直接向源码仓库提交 Markdown；提交进入 `main` 后，发布工作流会自动更新公开博客。

## 后台所需环境变量

| Variable | 作用 |
| --- | --- |
| `SITE_URL` | GitHub Pages 的公开博客地址 |
| `CONTENT_REPOSITORY` | 源码仓库，形如 `owner/repository`；双仓模式不得填写公开产物仓库 |
| `CONTENT_BRANCH` | 内容分支，通常为 `main` |
| `CONTENT_GITHUB_TOKEN` | Fine-grained PAT，授予该仓库 Contents: Read and write |
| `GITHUB_OAUTH_CLIENT_ID` | GitHub OAuth App Client ID |
| `GITHUB_OAUTH_CLIENT_SECRET` | GitHub OAuth App Client secret |
| `GITHUB_SESSION_SECRET` | 至少 32 个随机字符的后台会话密钥 |
| `ADMIN_GITHUB_LOGINS` | 允许登录的 GitHub 用户名，用逗号分隔 |
| `GITHUB_OAUTH_REDIRECT_URI` | 可选；反向代理或多域名时显式指定 OAuth 回调地址 |
| `OSS_ENDPOINT` | OSS 区域 Endpoint，例如 `https://oss-cn-hangzhou.aliyuncs.com` |
| `OSS_BUCKET` | 存放公开媒体的 Bucket 名称 |
| `OSS_ACCESS_KEY_ID` / `OSS_ACCESS_KEY_SECRET` | 仅授予该 Bucket 指定前缀写入权限的 RAM 凭据 |
| `OSS_PREFIX` | 可选；对象前缀，默认 `blog-media` |
| `OSS_PUBLIC_BASE_URL` | 可选；绑定 CDN/自定义域名后的公开媒体根地址 |
| `OSS_MAX_UPLOAD_MB` | 可选；单文件上限，默认 200 |

后台地址假设为 `https://admin.example.com` 时，OAuth App 的 Callback URL 是：

```text
https://admin.example.com/api/auth/github/callback
```

后台写入源码仓库时使用 `CONTENT_GITHUB_TOKEN`，而不是 OAuth 登录令牌。这样访问者的登录授权只负责身份识别，内容写入权限始终留在服务端。双仓模式下，应为私有源码仓库单独创建 Fine-grained PAT；公开产物仓库只接受 Actions Deploy Key。

## 阿里云 OSS 媒体上传

图片、音频和视频不会进入 Git 仓库。后台校验登录者与文件元数据后，使用后台保存的 OSS AccessKey 为单个对象签发十分钟有效、固定对象路径和限定大小的 Post Policy；浏览器随后直接上传到 OSS，Markdown 只保存公开 URL。

因此需要在 OSS Bucket 设置中完成两件事：

1. 配置 CORS，允许后台域名 `POST` 到 Bucket；允许的请求头至少包含 `*`，暴露头包含 `ETag`。
2. 让媒体对象可公开读取，或为 `OSS_PUBLIC_BASE_URL` 配置可公开访问的 CDN/自定义域名。RAM 用户只应拥有 `${OSS_PREFIX:-blog-media}/*` 的写入权限，不要使用主账号 AccessKey。

后台不会把 `OSS_ACCESS_KEY_SECRET`、Policy 签名以外的凭据发到浏览器；Policy 到期或文件大小超限后上传会被 OSS 拒绝。大文件不经过后台服务，因此不会受 Git 历史或后台运行时磁盘限制。

## 三种部署方式

公开博客始终部署在 GitHub Pages；以下方式只部署带 `/admin` 与 `/api/*` 的独立后台。后台来自 `hd-garden` 包内的 `app/admin` 与 `app/api/admin`，不是另一个源码仓库或另一套编辑器。三种方式使用同一组环境变量与同一份源码，域名不同只需同步更新后台的 `ADMIN_URL`、OAuth Callback URL，以及博客 `site.config.yaml` 里的 `adminUrl`。

### 1. 本地部署

复制 `.env.example` 为 `.env.admin.local`，填入后台变量后运行：

```bash
npm ci
npm run admin:local
```

`admin:local` 会读取 `.env.admin.local`；这些值只留在服务端，不写进公开构建。后台监听 `http://localhost:3000/admin`。本地 OAuth App 回调地址为：

```text
http://localhost:3000/api/auth/github/callback
```

也可使用容器保持后台常驻：

```bash
cp .env.example .env.admin.local
docker compose -f docker-compose.admin.yml up --build -d
```

### 2. 阿里云

仓库提供 `Dockerfile`，可部署到 ECS、ACK 或任意兼容 OCI 镜像的阿里云服务。最小 ECS 流程：

```bash
docker build -t markdown-blog-admin .
docker run -d --name markdown-blog-admin --env-file .env.admin.local \
  -p 3000:3000 --restart unless-stopped markdown-blog-admin
```

在 SLB、Nginx 或应用网关上把 HTTPS 域名反向代理到 `3000` 端口。生产环境必须让 `SITE_URL` 指向 GitHub Pages，`GITHUB_OAUTH_REDIRECT_URI` 指向这个 HTTPS 后台域名。镜像可以推送至阿里云容器镜像服务后由 ECS/ACK 拉取；不把 `.env.admin.local` 打进镜像。

### 3. Cloudflare Workers

本地安装并登录 Wrangler 后：

```bash
npx wrangler login
npm run admin:cloudflare -- --name your-blog-admin
```

也可以在 GitHub 仓库设置 `CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID` 两个 Actions Secret，然后手动运行 **Deploy admin to Cloudflare** 工作流并输入 Worker 名称。部署后在 Cloudflare Dashboard 为 Worker 配置环境变量与 Secrets，再绑定后台域名。

Cloudflare 的构建产物由 `vinext build` 生成在 `dist/server/`；工作流使用其中的 `wrangler.json` 与 `dist/client` 静态资产。不要把公开博客改部署到 Worker，公开端仍应保持 GitHub Pages。

## 发布模型

- 本地媒体：后台直接上传图片、音频、视频到阿里云 OSS；文章只保存 OSS/CDN URL，不保存二进制文件到 Git。
- 置顶博文：根据内容索引中的 `posts/...md` 源路径定位仓库里的 `content/posts/...md`，只修改对应博文 front matter 的 `pinned` 布尔值，保留书籍字段、封面、注释、日期写法及正文原始字节；路径转换只允许留在博文目录内。
- 分发：后台向 X 或你配置的 CSDN、知乎、掘金 webhook 发出请求；不保存正文副本。

因此源码仓库始终是唯一内容真源；公开产物仓库只是可重建缓存。即使后台服务或公开仓库更换，博客仍可从源码完整构建。

## Compose 写作台

后台有几页服务 Compose 写作层。它们只读源码仓库（`CONTENT_REPOSITORY`），不写稿件；没配置仓库时，交互块总览、从稿件打开和草稿预览会说明缺什么，组件工作台和组件清单照常可用：

| 页面 | 作用 |
| --- | --- |
| `/admin/ui` | 组件工作台：用自然语言生成或修改一块 `garden compose`，手改时即时重绘，不再调用模型；改好后复制围栏或写回命令带回本地 |
| `/admin/ui/catalog` | 组件清单：有哪些组件和配方，各能做成什么样 |
| `/admin/ui/blocks` | 交互块总览：所有稿件（含草稿）里的块和状态 |
| `/admin/preview/<稿件路径>` | 草稿预览：渲染仓库里的任意一篇稿 |
| `/admin/ui/evals` | 模型自检：用回归集给当前模型和提示词打分 |

分发到 CSDN、知乎、掘金时，`garden compose` 块会换成可读的 Markdown 版，并附原文链接。

模型密钥只放在这个后台服务上：

| Variable | 作用 |
| --- | --- |
| `UI_MODEL_BASE_URL` | OpenAI 兼容接口的根地址 |
| `UI_MODEL_API_KEY` | 模型密钥，不进浏览器和公开构建 |
| `UI_MODEL_NAME` | 模型名 |
| `UI_DRAFT_RATE_LIMIT` | 可选；每个登录用户每小时的生成次数，默认 60 |
| `GITHUB_API_URL` | 可选；GitHub API 根地址，用于 GitHub Enterprise 或本地测试替身，默认 `https://api.github.com` |

交互、接口和带回稿件的方式见 Compose 写作层。

### 后台与发布契约

后台随同一个 Garden 引擎构建，不是另一套需要手动追版本的内容格式。工作台、模型自检、CLI 与发布使用同一份 Compose 解析器和配方；原生布局与交互组件都从解析树识别，不把代码示例里的标签当成组件。交互块总览仅扫描真正的博文，排除附件目录里的 Markdown；同一书籍的多篇笔记分别保留，书封面与文章封面不会因置顶操作被重写。

草稿页是**正文预览**，不是完整发布站点预览：复用 Markdown、安全 HTML、Compose 与隔离 sandbox 渲染，Markdown 图片及 HTML 图片/音视频经登录后资源代理，附件目录里的数据遵循发布时的路径边界。站点主题、封面、目录、发现索引和完整附件构建结果仍以 `garden build` + `garden pages:validate` 为准；正文预览不会写回稿件，也不替代发布门禁。
