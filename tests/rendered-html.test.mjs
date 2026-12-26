import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";
import "./workerd-modules.mjs";
import { homeListDate } from "../app/lib/a2-meta.ts";

const templateRoot = new URL("../", import.meta.url);
// Requests come from a browser, as on the site. (Without a User-Agent, vinext, like
// Next.js, streams page metadata into <body> whatever htmlLimitedBots says.)
const BROWSER_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36";
const unwrapKeepPunct = (html) => html.replace(/<span class="g-keep-punct">([\s\S]*?)<\/span>/gu, "$1");

async function render(pathname = "/", method = "GET") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${pathname}`, {
      method,
      headers: { accept: pathname === "/rss.xml" ? "application/rss+xml" : "text/html", "user-agent": BROWSER_UA },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the finished blog home", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>[^<]+<\/title>/i);
  assert.match(html, /记一些正在做的事/);
  assert.doesNotMatch(html, /class="sh-feature"[\s\S]{0,400}style="background:var\(--cover\)"/);
  assert.match(html, /<time class="num" dateTime="2026-10-16">2026 年 10 月 16 日<\/time>/);
  assert.match(html, new RegExp(`<time class="num" dateTime="2026-10-10">${homeListDate("2026-10-10")}</time>`));
  const rows = html.match(/<ol class="sh-rows"[\s\S]*?<\/ol>/)?.[0] ?? "";
  assert.doesNotMatch(rows, /2026-10-16|2026 年 10 月 16 日/);
  assert.equal(homeListDate("2026-09-22", new Date("2026-06-01T04:00:00Z")), "9 月 22 日");
  assert.equal(homeListDate("2025-09-22", new Date("2026-06-01T04:00:00Z")), "2025 年 9 月 22 日");
  assert.match(rows, new RegExp(`dateTime="2026-10-10">${homeListDate("2026-10-10")}`));
  const footer = html.match(/<footer class="sh-footer"[\s\S]*?<\/footer>/)?.[0] ?? "";
  assert.match(footer, /class="sh-foot-links"/);
  assert.match(footer, /GitHub/);
  assert.match(footer, /RSS\s*<\/a>/);
  assert.match(footer, /基于 <a [^>]*href="https:\/\/hedon\.top\/garden\/"[^>]*>Garden<\/a> 构建/);
  assert.doesNotMatch(footer, /aria-label/);
  const feature = html.match(/<article class="sh-feature"[\s\S]*?<\/article>/)?.[0] ?? "";
  assert.match(feature, /class="cover"/);
  assert.match(feature, /\/media\/covers\/windowsill-herbs\.svg/);
  assert.doesNotMatch(feature, /style="background/);
  const [blogPage, columnPage] = await Promise.all([
    readFile(new URL("../app/blog/[...path]/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/columns/[column]/[...path]/page.tsx", import.meta.url), "utf8"),
  ]);
  assert.doesNotMatch(blogPage, /readingTime/);
  assert.doesNotMatch(columnPage, /readingTime/);
  assert.match(html, /id="h-pin">置顶</);
  assert.doesNotMatch(html, /最近随想/);
  assert.doesNotMatch(html, /home-thought-list/);
  assert.match(html, /id="h-cols">专栏</);
  assert.match(html, /rel="me(?: [^"]*)?"/);
  assert.doesNotMatch(html, /section-index|pinned-list/);
  assert.match(html, /section-heading accent-heading/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/);
});

test("starter preview is removed from source and dependencies", async () => {
  const [page, layout, packageJson, siteHeader, contentModule] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    readFile(new URL("../app/components/SiteHeader.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/lib/content.ts", import.meta.url), "utf8"),
  ]);

  await assert.rejects(access(new URL("../app/_sites-preview", templateRoot)));
  assert.doesNotMatch(page, /SkeletonPreview|codex-preview/);
  assert.doesNotMatch(layout, /Starter Project|codex-preview/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  assert.match(siteHeader, /includeMatches:\s*true/);
  assert.match(siteHeader, /className="search-match"/);
  assert.match(contentModule, /toSearchableText/);
});

test("publishes a valid RSS feed", async () => {
  const xml = await readFile(new URL("../public/rss.xml", import.meta.url), "utf8");
  assert.match(xml, /^<\?xml version="1\.0"/);
  assert.match(xml, /<title>[^<]+<\/title>/);
  assert.match(xml, /<title>注意力也是一种界面<\/title>/);
  assert.match(xml, /<content:encoded><!\[CDATA\[/);
  assert.match(xml, /xmlns:content="http:\/\/purl\.org\/rss\/1\.0\/modules\/content\/"/);

  const postsXml = await readFile(new URL("../public/posts.xml", import.meta.url), "utf8");
  assert.match(postsXml, /<title>注意力也是一种界面<\/title>/);
});

test("renders complex Markdown, article covers", async () => {
  const [articleResponse, archiveResponse] = await Promise.all([
    render("/blog/markdown-lab"),
    render("/blog"),
  ]);

  assert.equal(articleResponse.status, 200);
  const article = await articleResponse.text();
  assert.match(article, /Markdown 复杂语法实验场/);
  // A one-line compare cell renders its whole 「X：Y」 text, colon included.
  const compare = article.match(/<div class="g-compare"[\s\S]*?<\/div>/u)?.[0] ?? "";
  assert.match(compare, /<span class="g-cmp-h"><span class="g-cmp-t"><span><strong>程序化<\/strong><\/span><\/span><span class="g-cmp-sep">：<\/span><\/span><span>结构化、强状态、可以穷举的场景。<\/span>/u);
  assert.match(compare, /<span class="g-cmp-h"><span class="g-cmp-t"><span>大模型<\/span><\/span><span class="g-cmp-sep">: <\/span><\/span><span>非结构化、需要理解语境的场景。<\/span>/u);
  // The title element holds the title only: the spaces around the colon belong to the separator.
  const titles = [...compare.matchAll(/<span class="g-cmp-t">([\s\S]*?)<\/span><span class="g-cmp-sep">/gu)].map((match) => match[1].replace(/<!-- -->|<[^>]+>/gu, ""));
  assert.ok(titles.length >= 2);
  for (const title of titles) assert.equal(title, title.trim(), JSON.stringify(title));
  const compareText = compare.replace(/<!-- -->|<[^>]+>/gu, "");
  assert.match(compareText, /程序化：结构化、强状态、可以穷举的场景。/u);
  assert.match(compareText, /大模型: 非结构化、需要理解语境的场景。/u);
  assert.match(article, /class="katex-display"/);
  assert.match(article, /language-mermaid/);
  assert.match(article, /data-mermaid-theme="a2"/);
  assert.match(article, /class="[^"]*g-mermaid/);
  assert.match(article, /mermaid-src/);
  assert.doesNotMatch(article, /mermaid-view-switcher/);
  assert.doesNotMatch(article, />图表<\/button>/);
  assert.doesNotMatch(article, />Code<\/button>/);
  assert.doesNotMatch(article, /mermaid-theme-picker|森林/);
  assert.match(article, /language-typescript/);
  assert.match(article, /language-python/);
  assert.match(article, /language-rust/);
  assert.match(article, /language-go/);
  assert.match(article, /language-sql/);
  assert.match(article, /language-swift/);
  assert.match(article, /<details>/);
  assert.match(article, /class="article-hero article-cover/);
  assert.match(article, /class="article-header article-summary-row/);
  assert.match(article, /class="article-reading-layout"/);
  assert.match(article, /class="article-reading-column"/);
  assert.doesNotMatch(article, /<strong>(?:提示|建议|告警|警示)<\/strong>/);
  assert.match(article, /markdown-alert-note/);
  assert.match(article, /markdown-alert-tip/);
  assert.match(article, /markdown-alert-warning/);
  assert.match(article, /markdown-alert-caution/);
  assert.match(unwrapKeepPunct(article), /普通补充信息会显示为「提醒」。/);
  assert.match(unwrapKeepPunct(article), /需要关注的风险会显示为「警告」。/);
  assert.match(unwrapKeepPunct(article), /可能造成严重后果的操作会显示为「注意」。/);
  assert.doesNotMatch(article, /\[!(?:NOTE|TIP|WARNING|CAUTION)\]/);
  assert.match(article, /<time class="dt-published" dateTime="2026-07-25T00:00:00\+08:00">2026 年 7 月 25 日<\/time>/);
  assert.doesNotMatch(article, /2026\/07\/25/);
  const meta = article.match(/<ul class="meta article-meta">[\s\S]*?<\/ul>/)?.[0] ?? "";
  const metaText = meta.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  assert.match(metaText, /^Your Name 2026 年 7 月 25 日 约 [\d,]+ 字$/);
  assert.doesNotMatch(meta, /<li>\s*<\/li>/);
  assert.doesNotMatch(meta, /分钟/);
  assert.match(article, /约 (?:<!-- -->)?[\d,]+(?:<!-- -->)? 字/);
  assert.ok(
    article.indexOf('class="article-header article-summary-row hero"') <
      article.indexOf('class="article-hero article-cover'),
    "article cover sits in the header after the title, at column width",
  );
  assert.ok(
    article.indexOf('class="article-header article-summary-row"') <
      article.indexOf('class="article-reading-layout"'),
    "article summary should be a distinct row above the body and table of contents",
  );

  const kv = await render("/a2/kv-cache");
  assert.equal(kv.status, 200);
  const kvHtml = await kv.text();
  assert.match(kvHtml, /2026 年 9 月 18 日/);
  assert.match(kvHtml, /约 (?:<!-- -->)?[\d,]+(?:<!-- -->)? 字/);
  assert.doesNotMatch(kvHtml, /mermaid-view-switcher/);
  assert.ok(
    kvHtml.indexOf('class="article-header article-summary-row hero"') <
      kvHtml.indexOf('class="article-hero article-cover'),
    "a2 cover stays below the title",
  );

  assert.equal(archiveResponse.status, 200);
  const archive = await archiveResponse.text();
  // The row cover was always clipped to 1px; it is no longer downloaded at all.
  assert.doesNotMatch(archive, /class="archive-cover"/);
  assert.match(archive, /class="archive-copy"/);
  assert.match(archive, /class="archive-meta" dateTime="2026-07-25">07-25</);
  assert.doesNotMatch(archive, /\?topic=|class="sh-filters" aria-label="按分类筛选"/);
});

test("renders a column entry cover when its source article defines one", async () => {
  const [columnEntry, view, i18n] = await Promise.all([
    readFile(new URL("../app/columns/[column]/[...path]/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/components/PostReadingView.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/lib/i18n.ts", import.meta.url), "utf8"),
  ]);

  assert.match(columnEntry, /<PostReadingView[\s\S]*post=\{entry\}/);
  assert.match(view, /post\.cover \?/);
  assert.match(view, /className="article-hero article-cover/);
  assert.match(view, /src=\{post\.cover\}/);
  assert.match(view, /alt=\{t\.coverLabel\(displayTitle\)\}/);
  assert.match(i18n, /coverLabel: \(title: string\) => `\$\{title\} 封面`/);
  assert.doesNotMatch(view, /coverAlt/);
  assert.doesNotMatch(columnEntry, /coverAlt/);
});

test("hides empty home sections and gives every content index an intentional empty state", async () => {
  const [home, archive, columns, emptyState] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/components/BlogArchive.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/columns/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/components/ContentEmptyState.tsx", import.meta.url), "utf8"),
  ]);

  assert.match(home, /pinned\.length > 0/);
  assert.match(home, /posts\.length > 0/);
  assert.doesNotMatch(home, /最近随想|ThoughtCard|getPublishedThoughts/);
  assert.match(home, /columns\[0\]/);
  assert.match(archive, /ContentEmptyState kind="posts"/);
  assert.match(columns, /ContentEmptyState kind="columns"/);
  assert.match(columns, /column-feature-cover/);
  assert.match(columns, /siteConfig\.pages\.columns\.subtitle/);
  assert.doesNotMatch(columns, /与文章分类相互独立/);
  assert.match(emptyState, /content-empty-state/);
});

test("the example post keeps a wide local image, and tags create a release", async () => {
  const [post, image, measure, publish, a2] = await Promise.all([
    readFile(new URL("../content/posts/windowsill-herbs.md", import.meta.url), "utf8"),
    readFile(new URL("../content/assets/windowsill-herbs/sill.svg", import.meta.url), "utf8"),
    readFile(new URL("../app/components/ArticleMeasure.tsx", import.meta.url), "utf8"),
    readFile(new URL("../.github/workflows/publish.yml", import.meta.url), "utf8"),
    readFile(new URL("../app/styles/a2.css", import.meta.url), "utf8"),
  ]);
  assert.match(post, /!\[朝北的窗台，从左到右是罗勒、薄荷和一只空盆。\]\(\.\.\/assets\/windowsill-herbs\/sill\.svg\)/);
  assert.doesNotMatch(post, /oss-|aliyuncs|myqcloud/i);
  // a 2x asset: 2560 pixels wide, displayed at 1280, so it widens to the 1040px cap
  assert.match(image, /width="2560" height="840" viewBox="0 0 1280 420"/);
  assert.match(measure, /querySelectorAll<HTMLElement>\("\.fig"\)/);
  assert.match(measure, /figureBreakout\(\{/);
  // images show at their natural size, capped at the column; only widened ones get an inline width
  const figImg = a2.match(/\.markdown-body \.fig-card img \{[^}]*\}/)?.[0] ?? "";
  assert.match(figImg, /width: auto;/);
  assert.match(figImg, /max-width: 100%;/);
  assert.doesNotMatch(figImg, /(^|[\s;{])width: 100%/);
  assert.match(measure, /image\.style\.removeProperty\("width"\)/);
  assert.match(measure, /figureImageWidth\(\{ naturalWidth: pixels, attrWidth, widened: breakout\.left > 0 \}\)/);
  assert.doesNotMatch(measure, /imageDisplayWidth/);
  assert.match(measure, /naturalWidth/);
  assert.match(publish, /if: github\.event_name == 'push' && startsWith\(github\.ref, 'refs\/tags\/v'\)/);
  assert.match(publish, /node scripts\/release-notes\.mjs/);
  assert.doesNotMatch(publish, /--generate-notes/);

  const response = await render("/blog/windowsill-herbs");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /\/media\/assets\/windowsill-herbs\/sill\.svg/);
  // Its size is read at build time: the 1040px breakout and the image box are there before it loads.
  assert.match(html, /<figure class="fig fig-wide" style="--wl:150px;--wr:150px">/);
  assert.match(html, /<img[^>]*width="2560" height="840" data-nw="2560" data-bw="1280" style="width:1280px"/);
  assert.match(html, /朝北的窗台，从左到右是罗勒、薄荷和一只空盆。/);
  assert.doesNotMatch(html, /oss-|aliyuncs|myqcloud/i);
  // the markdown syntax tree never leaks onto the image as an attribute
  const images = html.match(/<img\b[^>]*>/g) ?? [];
  assert.ok(images.some((tag) => tag.includes("sill.svg")));
  for (const tag of images) assert.doesNotMatch(tag, /\snode=/);
});

test("columns index shows the configured subtitle", async () => {
  const response = await render("/columns");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /class="sh-deck">按顺序读的一组文章。<\/p>/);
  assert.doesNotMatch(html, /与文章分类相互独立/);
});

test("renders safe external embeds and the complete GitHub profile experience", async () => {
  const [markdown, embed, garden, github, liveGithub, workflow, docs] = await Promise.all([
    readFile(new URL("../app/components/MarkdownArticle.tsx", import.meta.url), "utf8"),
    readFile(new URL("../ui/garden/player.mjs", import.meta.url), "utf8"),
    readFile(new URL("../app/components/GardenMediaGuide.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/components/GithubProfile.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/components/GithubLiveOverview.tsx", import.meta.url), "utf8"),
    readFile(new URL("../.github/workflows/pages.yml", import.meta.url), "utf8"),
    readFile(new URL("../docs/content-authoring.md", import.meta.url), "utf8"),
  ]);

  assert.match(markdown, /garden-block/);
  assert.match(markdown, /className: "ext"/);
  assert.match(embed, /youtube-nocookie\.com\/embed/);
  assert.match(embed, /player\.bilibili\.com\/player\.html/);
  assert.match(embed, /\["http:", "https:"\]\.includes\(url\.protocol\)/);
  assert.match(garden, /GardenMediaGuide/);
  assert.match(docs, /把可播放的视频链接单独占一行/);
  assert.match(github, /pinnedItems\(first: 6/);
  assert.match(github, /totalCommitContributions/);
  assert.match(github, /contributionCalendar/);
  assert.match(github, /status \{ message emoji \}/);
  assert.match(github, /events\/public\?per_page=100/);
  assert.match(liveGithub, /cache: "no-store"/);
  assert.match(liveGithub, /本次访问已同步/);
  assert.match(liveGithub, /statusMessage\?\.trim\(\) \|\| profileBio/);
  assert.match(workflow, /GITHUB_TOKEN: \$\{\{ github\.token \}\}/);
});

test("renders every reading TOC link with a matching Markdown heading ID", async () => {
  const response = await render("/blog/markdown-lab");
  assert.equal(response.status, 200);
  const html = await response.text();
  const toc = html.match(/<aside class="toc[\s\S]*?<\/aside>/u)?.[0];
  assert.ok(toc, "the Markdown lab should render a table of contents");
  const targets = [...toc.matchAll(/href="#([^"]+)"/gu)].map((match) => match[1]);
  assert.ok(targets.length > 0, "the Markdown lab should expose TOC links");
  for (const target of targets) {
    assert.match(html, new RegExp(`id="${target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`, "u"));
  }
});

test("heading anchors carry no underline while a link inside a heading keeps its own", async () => {
  const html = await (await render("/blog/markdown-lab")).text();
  const styles = await readFile(new URL("../app/styles/a2.css", import.meta.url), "utf8");
  // Every h2–h4 wraps its text in the h-anchor link.
  const body = html.slice(html.indexOf('<div class="markdown-body'), html.indexOf('id="footnote-label"'));
  const headings = [...body.matchAll(/<h([234]) id="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/gu)]
    .filter(([, , id]) => id !== "footnote-label")
    .map(([all, level, , inner]) => [all, level, inner]);
  assert.ok(headings.length > 3);
  for (const [, , inner] of headings) assert.match(inner, /<a href="#[^"]+" class="h-anchor"[ >]/u);
  // The external link inside a heading stays an a.ext.
  const withExt = headings.find(([, , inner]) => inner.includes("typora.io"));
  assert.ok(withExt, "markdown-lab should have a heading with an external link");
  assert.match(withExt[2], /<a href="https:\/\/typora\.io\/" class="ext"/u);
  // Split around the link, the heading still has exactly one self-link, and is marked .h-split.
  assert.equal(withExt[2].match(/class="h-anchor"/gu)?.length, 1);
  assert.match(withExt[0], /^<h3 id="[^"]+" class="h-split">/u);
  // The stretched self-link reads as the whole heading.
  assert.match(withExt[2], /<a href="#[^"]+" class="h-anchor" aria-label="标题里的 Typora 外链">标题里的 <\/a>/u);
  for (const [, , inner] of headings) assert.equal(inner.match(/class="h-anchor"/gu)?.length, 1);
  assert.match(styles, /\.markdown-body \.h-anchor,\n\.markdown-body \.h-anchor:hover,\n\.markdown-body \.h-anchor:active \{\n  color: inherit;\n  text-decoration: none;/);
  assert.match(styles, /\.markdown-body :is\(h2, h3, h4\):has\(\.h-anchor:focus-visible\) \{\n  outline: 2px solid/);
  // The h-anchor rule must not reach a.ext, which keeps the body-link underline.
  assert.doesNotMatch(styles, /\.h-anchor a|\.h-anchor \.ext/);
});

test("publishes discovery routes, and real integration adapters", async () => {
  const [sitemapResponse, robotsResponse, gardenResponse] = await Promise.all([
    render("/sitemap.xml"),
    render("/robots.txt"),
    render("/garden"),
  ]);

  assert.equal(sitemapResponse.status, 200);
  const sitemap = await sitemapResponse.text();
  assert.match(sitemap, /\/blog\/markdown-lab/);
  assert.match(sitemap, /\/columns\/building-in-public\/smallest-closed-loop/);
  assert.doesNotMatch(sitemap, /\/garden/);

  assert.equal(gardenResponse.status, 404);

  assert.equal(robotsResponse.status, 200);
  const robots = await robotsResponse.text();
  assert.match(robots, /Sitemap: .*\/sitemap\.xml/);


  const [comments, giscus, webmentions, search, columns] = await Promise.all([
    readFile(new URL("../app/components/Comments.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/components/GiscusComments.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/components/Webmentions.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/components/SiteHeader.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/columns/page.tsx", import.meta.url), "utf8"),
  ]);
  assert.match(giscus, /https:\/\/giscus\.app\/client\.js/);
  assert.doesNotMatch(comments, /localStorage/);
  assert.doesNotMatch(giscus, /localStorage/);
  assert.match(webmentions, /mentions\.jf2|endpoint/);
  assert.match(search, /ArrowDown/);
  assert.match(search, /previousFocusRef/);
  assert.doesNotMatch(columns, /columns\[0\]/);
});

test("keeps the admin studio protected and writes content through GitHub", async () => {
  const response = await render("/api/admin/posts/pin", "PATCH");
  assert.equal(response.status, 401);

  const [
    adminPage,
    postApi,
    distributionApi,
    githubContent,
    workflow,
    verifyWorkflow,
  ] = await Promise.all([
    readFile(new URL("../app/admin/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/posts/pin/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/api/admin/distribution/route.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/lib/github-content.ts", import.meta.url), "utf8"),
    readFile(new URL("../.github/workflows/pages.yml", import.meta.url), "utf8"),
    readFile(new URL("../.github/workflows/verify.yml", import.meta.url), "utf8"),
  ]);

  assert.match(adminPage, /api\/auth\/github/);
  assert.match(adminPage, /AdminDashboard/);
  assert.match(postApi, /updateRepositoryPostPinned/);
  assert.match(githubContent, /CONTENT_GITHUB_TOKEN/);
  assert.match(githubContent, /async function mutateRepository/);
  assert.match(githubContent, /repositoryPostPath\(input\.sourcePath\)/);
  assert.match(githubContent, /JSON\.stringify\(\{ \.\.\.payload, branch: config\.branch \}\)/);
  assert.doesNotMatch(githubContent, /const \{ config, response \} = await requestRepository/);
  assert.match(distributionApi, /X_USER_ACCESS_TOKEN/);
  assert.match(distributionApi, /CSDN_SYNC_WEBHOOK/);
  assert.match(workflow, /actions\/deploy-pages/);
  assert.match(workflow, /pages_repository/);
  assert.match(workflow, /PAGES_DEPLOY_KEY/);
  assert.match(workflow, /prepare-pages-output\.mjs/);
  assert.match(workflow, /site-publish-config\.mjs/);
  assert.match(verifyWorkflow, /pages:validate/);
});

test("article headers render tag chips under the meta row without topic links", async () => {
  const [postResponse, columnResponse] = await Promise.all([
    render("/blog/markdown-lab"),
    render("/columns/building-in-public/ship-with-evidence"),
  ]);
  for (const [response, tags] of [
    [postResponse, ["Markdown", "Typora", "Mermaid", "KaTeX"]],
    [columnResponse, ["验证", "发布"]],
  ]) {
    assert.equal(response.status, 200);
    const html = await response.text();
    const header = html.match(/<header class="article-header[\s\S]*?<\/header>/)?.[0] ?? "";
    assert.ok(header, "article header renders");
    const meta = header.indexOf('class="meta article-meta"');
    const row = header.indexOf('class="article-tagrow"');
    assert.ok(meta >= 0 && row > meta, "tag row sits right after the meta row");
    for (const tag of tags) {
      // Link, straight at the exported list address (/blog/, no 301 first).
      assert.match(header, new RegExp(`<a href="/blog\\?t=${encodeURIComponent(tag)}" class="tag-chip p-category">#(<!-- -->)?${tag}</a>`));
    }
    assert.doesNotMatch(header, /class="cat"|\/blog\?topic=/);
    assert.doesNotMatch(html, /class="article-tags"/);
  }
});

test("posts have no topic: no field, no filter, no label", async () => {
  const files = [
    "scripts/build-content.mjs", "scripts/check-post.mjs", "scripts/new-post.mjs",
    "app/lib/content.ts", "app/garden-modules.d.ts", "app/page.tsx",
    "app/components/SiteHeader.tsx", "app/components/BlogArchive.tsx", "app/tags/page.tsx",
    "app/components/AdminDashboard.tsx", "app/admin/page.tsx", "app/a2/[slug]/page.tsx", "app/lib/a2-preview.ts",
    "app/globals.css", "Makefile", "templates/site/Makefile", "docs/content-authoring.md", "docs/quick-start.md",
  ];
  for (const file of files) {
    const source = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
    const meaningful = source.replace(/\/\/ Older posts may still carry `topic:`; it is no longer used\.\n\s*delete data\.topic;/, "");
    assert.doesNotMatch(meaningful, /\btopics?\b|TOPIC/, `${file} still mentions topic`);
  }
});

test("/blog rows show the post's column, linked to that column; other posts show nothing there", async () => {
  const response = await render("/blog");
  assert.equal(response.status, 200);
  const html = await response.text();
  const rows = [...html.matchAll(/<li class="sh-row">[\s\S]*?<\/li>/g)].map((match) => match[0]);
  assert.ok(rows.length >= 9);
  const inColumn = rows.find((row) => row.includes("/blog/building-in-public/ship-with-evidence"));
  assert.match(inColumn ?? "", /<a (?=[^>]*class="cat")(?=[^>]*href="\/columns#building-in-public")[^>]*>一个人造产品<\/a>/);
  const standalone = rows.find((row) => row.includes("/blog/markdown-lab"));
  assert.ok(standalone);
  assert.doesNotMatch(standalone, /class="cat"/);
});

test("/blog filters by several tags through the URL, and /tags is only an index", async () => {
  const [archive, source, tagsPage, redirect, shell] = await Promise.all([
    render("/blog").then((response) => response.text()),
    readFile(new URL("../app/components/BlogArchive.tsx", import.meta.url), "utf8"),
    render("/tags").then((response) => response.text()),
    readFile(new URL("../app/components/TagRedirect.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/styles/shell.css", import.meta.url), "utf8"),
  ]);
  const chips = archive.match(/<ul class="sh-tagchips" aria-label="按标签筛选">[\s\S]*?<\/ul>/)?.[0] ?? "";
  assert.match(chips, /<button type="button" class="sh-tagchip" aria-pressed="false">/);
  assert.match(archive, /<span aria-live="polite">共 <!-- -->?10<!-- -->? 篇<\/span>|<span aria-live="polite">共 10 篇<\/span>/);
  assert.match(source, /searchParams\.getAll\(TAG_PARAM\)/);
  assert.match(source, /filterByTags\(posts, selected\)/);
  assert.match(source, /router\.push\(tagFilterHref/);
  assert.match(source, /没有同时带这些标签的文章。/);
  assert.match(source, /清除/);
  assert.match(source, /`展开全部 \$\{options\.length\} 个标签`/);
  assert.match(source, /expanded \? "收起"/);
  assert.doesNotMatch(source, /topic|按分类筛选/);

  assert.match(tagsPage, /<ul class="sh-tagchips sh-tagindex" aria-label="全部标签">/);
  assert.match(tagsPage, /<a href="\/blog\?t=Markdown" class="sh-tagchip">#<!-- -->Markdown<span class="n num">/);
  assert.doesNotMatch(tagsPage, /aria-pressed|sh-tagresult|分类/);
  assert.match(redirect, /router\.replace\(target\)/);

  assert.match(shell, /\.sh-tagchips\{display:flex;flex-wrap:wrap;gap:12px 8px/);
  assert.match(shell, /\.sh-tagchip\[aria-pressed="true"\]\{background:var\(--chip-on\);color:var\(--chip-on-text\)/);
  assert.match(shell, /\.sh-tagchip:disabled\{/);
  // the expand control is a text button, not a chip
  assert.match(shell, /\.sh-tagmore\{[^}]*border:0;background:none;color:var\(--blue\)[^}]*text-decoration:underline/);
  assert.match(shell, /\.sh-tagchip::after,\.sh-tagmore::after\{[^}]*height:44px/);
});

test("/blog renders the full list on the server, before any script runs", async () => {
  const [response, page, generated] = await Promise.all([
    render("/blog"),
    readFile(new URL("../app/blog/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../.garden/generated-content.ts", import.meta.url), "utf8"),
  ]);
  assert.equal(response.status, 200);
  const html = await response.text();
  // Anything React streams in later sits in a hidden block; the list must come before it.
  const hiddenAt = html.search(/<div hidden id="S:/);
  const visible = hiddenAt >= 0 ? html.slice(0, hiddenAt) : html;
  const posts = JSON.parse(generated.match(/export const posts = (\[[\s\S]*?\]) as ContentEntry\[\];/)[1]);
  assert.ok(posts.length >= 9);
  for (const post of posts) {
    assert.ok(visible.includes(`href="/blog/${post.path}"`), `${post.path} is in the server-rendered list`);
    assert.ok(visible.includes(post.title.replace(/&/g, "&amp;")), `${post.title} is in the server-rendered list`);
  }
  assert.match(page, /<Suspense fallback=\{<BlogArchiveFallback posts=\{list\} series=\{series\} \/>\}>/);
});

test("palette keeps WCAG AA 4.5:1 contrast across light and dark themes", async () => {
  const tokens = await readFile(new URL("../app/styles/tokens.css", import.meta.url), "utf8");
  const block = (css, start) => css.slice(css.indexOf(start), css.indexOf("}", css.indexOf(start)));
  const light = block(tokens, ":root,\n:root[data-theme=\"light\"] {");
  const dark = block(tokens, ":root[data-theme=\"dark\"],\nhtml[data-theme=\"dark\"] {");
  const token = (css, name) => css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))?.[1];

  const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  for (const [theme, css] of [["light", light], ["dark", dark]]) {
    const pairs = [["soft", "chip"], ["soft", "chip-hover"], ["ink", "chip-hover"], ["chip-on-text", "chip-on"], ["muted", "paper"], ["muted", "chip"], ["muted", "card-hover"], ["blue", "paper"]];
    for (const [fg, bg] of pairs) {
      const r = ratio(token(css, fg), token(css, bg));
      assert.ok(r >= 4.5, `${theme} ${fg} on ${bg}: ${r.toFixed(2)}`);
    }
  }
});

test("references render as a numbered list with the source site after each title", async () => {
  const [response, generated] = await Promise.all([
    render("/blog/markdown-lab"),
    readFile(new URL("../.garden/generated-content.ts", import.meta.url), "utf8"),
  ]);
  assert.equal(response.status, 200);
  const html = await response.text();
  const section = html.match(/<section class="article-references[^"]*"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.ok(section, "references section");
  assert.match(section, /class="article-references is-split"/);
  assert.match(section, /<h2 id="article-references-heading">参考<\/h2>/);
  assert.match(section, /<ol>/);
  assert.doesNotMatch(section, /<table|<td|<tr/);
  assert.equal((section.match(/<li>/g) ?? []).length, 6);
  assert.match(generated, /"domain":\s*"spec\.commonmark\.org"/);
  assert.match(section, /<a href="https:\/\/spec\.commonmark\.org\/" rel="noreferrer">CommonMark Spec<\/a> <span class="ref-domain">spec\.commonmark\.org<\/span>/);
  assert.match(section, /<span class="ref-domain">github\.github\.com<\/span>/);
  assert.match(section, /<li><span class="ref-title">《The Elements of Typographic Style》<\/span><\/li>/);
});

test("callouts render all five alert kinds", async () => {
  const response = await render("/blog/markdown-lab");
  const html = await response.text();
  for (const kind of ["note", "tip", "important", "warning", "caution"]) {
    assert.match(html, new RegExp(`markdown-alert markdown-alert-${kind}`));
  }
});

test("link cards: inline links keep the text and get a preview card, standalone links become the card", async () => {
  const html = await (await render("/blog/markdown-lab")).text();
  const section = html.slice(html.indexOf('id="链接卡片"'), html.indexOf('id="数学公式"'));
  assert.match(section, /<p>[^]*?<a href="https:\/\/github\.com\/remarkjs\/remark-gfm" class="ext"[^>]*>(<span class="fav-keep"><img class="fav"[^>]*>remark-gfm<\/span>|remark-gfm)<\/a>[^]*?<\/p>\s*<div class="link-cards" data-card-url="https:\/\/github\.com\/remarkjs\/remark-gfm">/u);
  const preview = section.match(/<div class="link-cards" data-card-url="https:\/\/github\.com\/remarkjs\/remark-gfm">[^]*?<\/div>/u)?.[0] ?? "";
  assert.match(preview, /<a class="link-card"[^>]*tabindex="-1"[^>]*aria-hidden="true"/u);
  assert.doesNotMatch(section, /<p>\s*<a href="https:\/\/katex\.org\/docs\/supported\.html"/u);
  const standalone = section.match(/<div class="link-cards" data-card-url="https:\/\/katex\.org\/docs\/supported\.html">[^]*?<\/div>/u)?.[0] ?? "";
  assert.ok(standalone, "standalone card rendered");
  assert.doesNotMatch(standalone, /tabindex|aria-hidden="true"[^>]*class="link-card"|class="link-card"[^>]*aria-hidden/u);
  assert.equal((section.match(/https:\/\/katex\.org\/docs\/supported\.html"/gu) ?? []).length, 2);
  assert.match(standalone, /<span class="lc-title" data-field="title">[^<]+<\/span>/u);
  assert.doesNotMatch(section, /<img class="lc-thumb" src="https?:/u);
  assert.match(section, /<code>\[文字\]\(https:\/\/example\.com\)\{card\}<\/code>/u);
  assert.doesNotMatch(section.replace(/<code>[^<]*<\/code>/gu, ""), /\{card\}/u);
  const feed = await readFile(new URL("../public/posts.xml", import.meta.url), "utf8");
  assert.doesNotMatch(feed.replace(/<code>[^<]*<\/code>/gu, ""), /\)\{card\}/u);
});

test("list pages: images below the fold are lazy, at most one cover loads early", async () => {
  for (const pathname of ["/", "/blog", "/columns"]) {
    const html = await (await render(pathname)).text();
    const images = html.match(/<img\b[^>]*>/gu) ?? [];
    const early = images.filter((tag) => /fetchPriority="high"|fetchpriority="high"/u.test(tag));
    assert.ok(early.length <= 1, `${pathname}: ${early.length} early images`);
    for (const tag of images) {
      if (early.includes(tag)) continue;
      assert.match(tag, /loading="lazy"/u, `${pathname}: ${tag}`);
    }
  }
});

test("no web font is preloaded: the page never uses one outside KaTeX", async () => {
  const html = await (await render("/")).text();
  assert.doesNotMatch(html, /rel="preload"[^>]*as="font"/u);
});

test("the header carries the brand logo, and the page links the configured icons", async () => {
  const html = await (await render("/")).text();
  assert.match(html, /<a href="\/" class="sh-word"><span class="sh-mark" aria-hidden="true"><svg [^>]*viewBox="6 2 18 27"[^>]*stroke="currentColor"/u);
  assert.match(html, /<link rel="icon" href="[^"]*\/favicon\.svg" type="image\/svg\+xml"\/>/u);
  assert.match(html, /<link rel="apple-touch-icon" href="[^"]*\/apple-touch-icon\.png" sizes="180x180"\/>/u);
  assert.match(html, /<span class="lbl">搜索<\/span>/u);
});

test("0.5.14: the header carries the no-JS menu links next to the ☰ button", async () => {
  const html = await (await render()).text();
  const header = html.match(/<header class="sh-header" id="site-header">[\s\S]*?<\/header>/)?.[0] ?? "";
  assert.ok(header, "header rendered with its id");
  assert.match(header, /<button class="sh-icon sh-menu-btn" type="button" aria-expanded="false" aria-controls="sh-menu" aria-label="打开菜单">/);
  assert.match(header, /<a class="sh-icon sh-menu-nojs" id="sh-menu-open" href="#sh-menu-on" aria-label="打开菜单"><span aria-hidden="true">☰<\/span><\/a>/);
  assert.match(header, /<a class="sh-icon sh-menu-nojs-close" href="#sh-menu-off" aria-label="关闭菜单"><svg/);
  assert.match(html, /<span class="sh-menu-target" id="sh-menu-on" aria-hidden="true"><\/span><span class="sh-menu-target" id="sh-menu-off" aria-hidden="true"><\/span><header class="sh-header" id="site-header">/);
  assert.match(header, /<nav class="sh-menu" id="sh-menu" aria-label="站点导航（移动端）">/);
});

test("header nav links follow trailingSlash (none in this server build) and still mark the current section", async () => {
  for (const [pathname, label] of [["/", null], ["/blog", "文章"], ["/tags", null], ["/columns", "专栏"]]) {
    const html = await (await render(pathname)).text();
    const bar = html.match(/<nav class="sh-nav"[\s\S]*?<\/nav>/)?.[0] ?? "";
    assert.ok(bar, `desktop nav on ${pathname}`);
    const links = [...bar.matchAll(/<a ([^>]*)>([^<]+)<\/a>/g)].map((m) => ({ attrs: m[1], text: m[2] }));
    assert.deepEqual(links.map((link) => link.attrs.match(/href="([^"]+)"/)[1]), ["/blog", "/columns", "/about"], pathname);
    assert.deepEqual(links.filter((link) => /aria-current="page"/.test(link.attrs)).map((link) => link.text), label ? [label] : [], pathname);
    const menu = html.match(/<nav class="sh-menu" id="sh-menu"[\s\S]*?<\/nav>/)?.[0] ?? "";
    assert.equal((menu.match(/href="\/(blog|columns|about)"/g) ?? []).length, 3, `mobile menu on ${pathname}`);
    assert.doesNotMatch(bar, /href="\/tags"/);
  }
});

test("/tags links point at the filtered list, shaped by trailingSlash (/blog?t=… here), URL-encoded", async () => {
  const html = await (await render("/tags")).text();
  const list = html.match(/<ul class="sh-tagchips sh-tagindex"[\s\S]*?<\/ul>/)?.[0] ?? "";
  const hrefs = [...list.matchAll(/<a [^>]*href="([^"]+)"[^>]*class="sh-tagchip"|<a class="sh-tagchip" href="([^"]+)"/g)].map((m) => m[1] ?? m[2]);
  assert.ok(hrefs.length > 3, `found ${hrefs.length} tag links`);
  for (const href of hrefs) {
    const decoded = href.replace(/&amp;/g, "&");
    assert.match(decoded, /^\/blog\?t=[^&]+$/u, href);
    const tag = new URL(decoded, "https://example.com").searchParams.get("t");
    assert.equal(decoded, `/blog?${new URLSearchParams({ t: tag })}`, "URL-encoded the same way the list reads it");
  }
  const source = await readFile(new URL("../app/tags/page.tsx", import.meta.url), "utf8");
  assert.match(source, /<Link className="sh-tagchip" href=\{siteHref\(articleTagHref\(tag\)\)\}>/u);
  const redirect = await readFile(new URL("../app/components/TagRedirect.tsx", import.meta.url), "utf8");
  assert.match(redirect, /siteHref\(tagFilterHref\(tags, ARTICLE_TAG_LIST\)\)/u);
});

test("Compose file renders cards on the server; the Markdown preview stays out of the page and is fetched on demand", async () => {
  const response = await render("/blog/windowsill-herbs-kit");
  assert.equal(response.status, 200);
  const html = await response.text();
  const visible = html.replace(/<script[\s\S]*?<\/script>/gu, "");
  assert.equal(visible.match(/class="gf single"/gu)?.length, 2);
  assert.equal(visible.match(/class="gf group"/gu)?.length, 1);
  assert.match(visible, /<a class="gf-btn pri" href="\/media\/assets\/windowsill-herbs-kit\/herb-kit\.zip" download="herb-kit\.zip"/u);
  assert.match(visible, /ZIP · 1\.8 KB/u);
  assert.match(visible, /JPG · 4\.3 MB/u);
  // Every format label is the extension in capitals.
  assert.match(visible, /class="gf-meta">MD · /u);
  assert.doesNotMatch(visible, /Markdown · /u);
  assert.equal(visible.match(/class="gf-btn gf-preview"/gu)?.length, 3);
  // The OSS row: open in a new tab and download, no preview.
  assert.match(visible, /<a class="gf-btn icon" href="https:\/\/upload\.wikimedia\.org\/[^"]+" target="_blank" rel="noopener noreferrer"/u);
  // The previewed document is nowhere in the page: not in the HTML, not in the RSC payload, not as source.
  assert.doesNotMatch(visible, /resolved/u);
  assert.doesNotMatch(html, /窗台香草浇水记录|土面下两指还湿就不浇|第 1 周|怎么记/u);
  // The page only links to the prerendered preview: the 预览 link (what a reader without JavaScript follows).
  assert.match(visible, /<a href="\/media\/assets\/windowsill-herbs-kit\/watering-log\.md\.preview\.html" target="_blank" rel="noopener noreferrer" class="gf-btn gf-preview"/u);
  const preview = await readFile(new URL("../public/media/assets/windowsill-herbs-kit/watering-log.md.preview.html", import.meta.url), "utf8");
  assert.match(preview, /<h1 id="gf-窗台香草浇水记录">窗台香草浇水记录<\/h1>/u);
});

test("a server build without trailingSlash links every page without the slash (no 308 per click)", async () => {
  const { findMisshapenLinks } = await import("../ui/garden/site-href.mjs");
  const pages = ["/", "/blog", "/columns", "/tags", "/about", "/blog/windowsill-herbs-kit"];
  const found = [];
  for (const pathname of pages) {
    const response = await render(pathname);
    assert.equal(response.status, 200, pathname);
    for (const href of findMisshapenLinks(await response.text(), { trailing: false })) found.push(`${pathname}: ${href}`);
  }
  assert.deepEqual(found, []);
});

test("the article code block labels its language through the shared mapping, next to the copy button", async () => {
  const response = await render("/blog/markdown-lab");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<div class="ux-cb"><pre class="code" data-language="PYTHON">/u);
  assert.doesNotMatch(html, /data-language="PY"/u);
  // ```typescript reads TS; Go, Rust, SQL keep their full names.
  assert.match(html, /<pre class="code" data-language="TS">/u);
  assert.doesNotMatch(html, /data-language="TYPESCRIPT"/u);
  for (const name of ["GO", "RUST", "SQL"]) assert.match(html, new RegExp(`data-language="${name}"`, "u"));
  // ```c# and ```c++ keep their symbols all the way to the label (they used to read "C").
  assert.match(html, /<pre class="code" data-language="C#"><code class="hljs language-c#">/u);
  assert.match(html, /<pre class="code" data-language="C\+\+"><code class="hljs language-c\+\+">/u);
  assert.doesNotMatch(html, /data-language="C"/u);
  // ```sh and ```bash both read SHELL.
  assert.equal(html.match(/<pre class="code" data-language="SHELL"><code class="hljs language-(?:sh|bash)">/gu)?.length, 2);
  assert.doesNotMatch(html, /data-language="BASH"/u);
});

test("article and column article pages link the RSS feed in <head> next to their canonical", async () => {
  for (const pathname of ["/blog/markdown-lab", "/columns/building-in-public/ship-with-evidence"]) {
    const html = await (await render(pathname)).text();
    const head = html.slice(0, html.indexOf("</head>"));
    assert.equal(head.match(/<link rel="alternate" type="application\/rss\+xml" href="[^"]*\/rss\.xml"\/>/gu)?.length, 1, `${pathname} should link the feed once`);
    assert.match(head, /<link rel="canonical" href="[^"]+"\/>/u, `${pathname} keeps its canonical`);
  }
});

test("the blog page is the sole canonical and BlogPosting original", async () => {
  const blog = await (await render("/blog/building-in-public/ship-with-evidence")).text();
  const column = await (await render("/columns/building-in-public/ship-with-evidence")).text();
  const blogHead = blog.slice(0, blog.indexOf("</head>"));
  const columnHead = column.slice(0, column.indexOf("</head>"));
  const canonical = (html) => [...html.matchAll(/<link rel="canonical" href="([^"]+)"/gu)].map((match) => match[1]);
  const blogCanonical = canonical(blogHead);
  const columnCanonical = canonical(columnHead);
  assert.equal(blogCanonical.length, 1);
  assert.equal(columnCanonical.length, 1);
  assert.match(blogCanonical[0], /\/blog\/building-in-public\/ship-with-evidence\/?$/u);
  assert.equal(columnCanonical[0], blogCanonical[0]);
  const jsonLd = [...blog.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/gu)].map((match) => JSON.parse(match[1]));
  const posting = jsonLd.find((item) => item["@type"] === "BlogPosting");
  assert.equal(posting["@type"], "BlogPosting");
  assert.equal(posting.headline, "03 · 带着证据发布");
  assert.equal(posting.description, "“我改完了”不是完成，“用户可以确认它好了”才是。");
  assert.equal(posting.datePublished, "2026-07-18");
  assert.equal(posting.url, blogCanonical[0]);
  const columnJson = [...column.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/gu)].map((match) => JSON.parse(match[1]));
  assert.equal(columnJson.filter((item) => item["@type"] === "BlogPosting").length, 0);
});

test("pages omit GoatCounter when NEXT_PUBLIC_GOATCOUNTER is unset", async () => {
  const html = await (await render("/")).text();
  assert.doesNotMatch(html, /gc\.zgo\.at\/count\.js/u);
  assert.doesNotMatch(html, /data-goatcounter=/u);
});

test("the 404 page has exactly one robots meta (noindex); ordinary pages write none and keep Google's preview limits", async () => {
  const missing = await render("/no-such-page");
  assert.equal(missing.status, 404);
  const head404 = (await missing.text()).split("</head>")[0];
  const robots = [...head404.matchAll(/<meta (?:name="robots" content="([^"]*)"|content="([^"]*)" name="robots")/gu)].map((match) => match[1] ?? match[2]);
  assert.deepEqual(robots, ["noindex"]);
  const home = (await (await render("/")).text()).split("</head>")[0];
  assert.doesNotMatch(home, /name="robots"/u);
  assert.match(home, /<meta name="googlebot" content="max-image-preview:large, max-snippet:-1, max-video-preview:-1"\/>/u);
  // noindex pages still say so.
  const admin = (await (await render("/a2")).text()).split("</head>")[0];
  assert.match(admin, /<meta name="robots" content="noindex, nofollow"\/>/u);
});

test("home list dates keep the year only outside the current year, per locale", async () => {
  const { homeListDate } = await import("../app/lib/a2-meta.ts");
  const now = new Date("2026-10-20T04:00:00Z");
  assert.equal(homeListDate("2026-09-18", now), "9 月 18 日");
  assert.equal(homeListDate("2025-12-19", now), "2025 年 12 月 19 日");
  assert.equal(homeListDate("2026-09-18", now, "en"), "Sep 18");
  assert.equal(homeListDate("2025-12-19", now, "en"), "Dec 19, 2025");
});

test("full list dates follow the site locale", async () => {
  const { fullListDate } = await import("../app/lib/a2-meta.ts");
  assert.equal(fullListDate("2025-07-21"), "2025 年 7 月 21 日");
  assert.equal(fullListDate("2025-07-21", "en"), "Jul 21, 2025");
});

test("column status is an enum with localized labels and Chinese back-compat", async () => {
  const i18n = await readFile(new URL("../app/lib/i18n.ts", import.meta.url), "utf8");
  assert.match(i18n, /columnOngoing: "连载中"/);
  assert.match(i18n, /columnCompleted: "已完结"/);
  assert.match(i18n, /columnOngoing: "Ongoing"/);
  assert.match(i18n, /columnCompleted: "Completed"/);
  const build = await readFile(new URL("../scripts/build-content.mjs", import.meta.url), "utf8");
  assert.match(i18n, /columnDefault: "持续更新"/);
  assert.match(i18n, /columnDefault: "Active"/);
  assert.match(build, /持续更新: "default"/);
  assert.match(build, /连载中: "ongoing"/);
  assert.match(build, /已完结: "completed"/);
  assert.match(build, /if \(raw === undefined\) return "default";/);
  const generated = await readFile(new URL("../.garden/generated-content.ts", import.meta.url), "utf8");
  assert.match(generated, /"columnStatus": "ongoing"/);
  assert.doesNotMatch(generated, /"columnStatus": "(连载中|持续更新|已完结)"/);
});


test("removed content pages and management endpoints are absent, not compatibility redirects", async () => {
  for (const pathname of ["/thoughts", "/thoughts/page/2", "/thoughts/rainy-night", "/api/admin/thoughts", "/api/admin/thoughts/rainy-night"]) {
    const response = await render(pathname);
    assert.equal(response.status, 404, pathname);
    assert.equal(response.headers.get("location"), null, pathname);
  }
});


test("arbitrary Admin draft paths reach authentication instead of a static-param 404", async () => {
  const response = await render("/admin/preview/posts/neutral/unpublished-draft");
  assert.equal(response.status, 307);
  assert.equal(new URL(response.headers.get("location"), "http://localhost").pathname, "/admin");
});
