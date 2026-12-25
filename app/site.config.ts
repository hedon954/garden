import { githubUrl, siteConfig as raw } from "@garden/site-config";

export type PageCopy = {
  title: string;
  subtitle: string;
};

export type AboutPage = PageCopy & {
  heading?: string;
  paragraphs?: string[];
  quote?: string;
  focus?: string[];
  cta?: { href: string; label: string };
};

export type SiteConfig = {
  name: string;
  tagline: string;
  description: string;
  locale: string;
  author: { name: string; github: string; githubBio: string; githubPinned?: string[] };
  pages: {
    home: PageCopy;
    blog: PageCopy;
    columns: PageCopy;
    about: AboutPage;
    garden?: PageCopy;
  };
  footer: string;
  /** 文章附件目录，相对站点根目录。省略时为 content/assets。 */
  assets?: string;
  url?: string;
  adminUrl?: string;
  goatcounter?: string;
  giscus?: false | { repo?: string; repoId?: string; category?: string; categoryId?: string };
  webmention?: { domain?: string };
  publish?: { repository?: string };
};

/** 站点身份来自根目录 site.config.yaml，由 garden sync 生成。 */
export const siteConfig = raw as SiteConfig;
export { githubUrl };

/** 列表页浏览器标题用站点名；页面大标题仍用 pages.*.title。 */
export const siteDocumentTitle = { absolute: siteConfig.name };
