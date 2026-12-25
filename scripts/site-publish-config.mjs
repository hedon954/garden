#!/usr/bin/env node
/**
 * Prepare a GitHub Pages build from site.config.yaml.
 * Writes SITE_URL and public integration values to GITHUB_ENV, and
 * pages_repository to GITHUB_OUTPUT.
 */
import fs from "node:fs";
import path from "node:path";
import {
  applySitePublicConfig,
  commentsConfigured,
  pagesRepositoryFrom,
} from "../ui/garden/site-public-config.mjs";

const siteRoot = path.resolve(process.env.GARDEN_SITE || process.cwd());
const lang = process.argv.includes("--en") ? "en" : "zh";
const requireComments = process.argv.includes("--require-comments");

const config = applySitePublicConfig(siteRoot, process.env);
const owner = process.env.GITHUB_REPOSITORY_OWNER || "";
const defaultUrl = owner ? `https://${owner}.github.io` : "";
if (!process.env.SITE_URL && defaultUrl) {
  process.env.SITE_URL = defaultUrl;
  process.env.NEXT_PUBLIC_SITE_URL = defaultUrl;
}

if (requireComments && !commentsConfigured(process.env)) {
  if (lang === "en") {
    process.stderr.write(`Comments are not configured yet; stopping the build.
1. Prepare a public GitHub repository and enable Discussions.
2. Open https://giscus.app, install the Giscus App, and pick the repository and category.
3. Write the four values into site.config.yaml:
   giscus:
     repo: owner/repository
     repoId: R_xxxxxxxxxx
     category: General
     categoryId: DIC_xxxxxxxxxx
To publish without comments, set giscus: false in site.config.yaml.
`);
  } else {
    process.stderr.write(`评论还没有配置，构建已停止。
1. 准备一个公开 GitHub 仓库，并开启 Discussions。
2. 打开 https://giscus.app/zh-CN ，安装 Giscus App，选中该仓库和分类。
3. 把四项写进 site.config.yaml：
   giscus:
     repo: owner/repository
     repoId: R_xxxxxxxxxx
     category: General
     categoryId: DIC_xxxxxxxxxx
确定不开放评论时，在 site.config.yaml 里写 giscus: false。留空和示例值都不会通过。
`);
  }
  process.exit(1);
}

if (process.env.GISCUS_DISABLED === "1") {
  process.stdout.write(lang === "en" ? "giscus: false; building without comments.\n" : "giscus: false，本次构建不开放评论。\n");
}

const lines = [
  `SITE_URL=${process.env.SITE_URL ?? ""}`,
  `NEXT_PUBLIC_SITE_URL=${process.env.NEXT_PUBLIC_SITE_URL ?? process.env.SITE_URL ?? ""}`,
  `ADMIN_URL=${process.env.ADMIN_URL ?? ""}`,
  `GISCUS_REPO=${process.env.GISCUS_REPO ?? ""}`,
  `GISCUS_REPO_ID=${process.env.GISCUS_REPO_ID ?? ""}`,
  `GISCUS_CATEGORY=${process.env.GISCUS_CATEGORY ?? ""}`,
  `GISCUS_CATEGORY_ID=${process.env.GISCUS_CATEGORY_ID ?? ""}`,
  `NEXT_PUBLIC_GISCUS_REPO=${process.env.NEXT_PUBLIC_GISCUS_REPO ?? process.env.GISCUS_REPO ?? ""}`,
  `NEXT_PUBLIC_GISCUS_REPO_ID=${process.env.NEXT_PUBLIC_GISCUS_REPO_ID ?? process.env.GISCUS_REPO_ID ?? ""}`,
  `NEXT_PUBLIC_GISCUS_CATEGORY=${process.env.NEXT_PUBLIC_GISCUS_CATEGORY ?? process.env.GISCUS_CATEGORY ?? ""}`,
  `NEXT_PUBLIC_GISCUS_CATEGORY_ID=${process.env.NEXT_PUBLIC_GISCUS_CATEGORY_ID ?? process.env.GISCUS_CATEGORY_ID ?? ""}`,
  `WEBMENTION_IO_DOMAIN=${process.env.WEBMENTION_IO_DOMAIN ?? ""}`,
  `NEXT_PUBLIC_GOATCOUNTER=${process.env.NEXT_PUBLIC_GOATCOUNTER ?? ""}`,
  "STATIC_EXPORT=1",
];

const githubEnv = process.env.GITHUB_ENV;
if (githubEnv) fs.appendFileSync(githubEnv, `${lines.join("\n")}\n`);
else process.stdout.write(`${lines.join("\n")}\n`);

const repository = pagesRepositoryFrom(config, process.env);
const githubOutput = process.env.GITHUB_OUTPUT;
if (githubOutput) fs.appendFileSync(githubOutput, `pages_repository=${repository}\n`);
