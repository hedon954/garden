/**
 * Public site settings live in site.config.yaml. Environment variables remain
 * a fallback so an older site can keep publishing while it moves the values.
 */
import fs from "node:fs";
import path from "node:path";
import { parse as parseYaml } from "yaml";

const GISCUS_PLACEHOLDERS = new Set(["owner/repository", "R_xxxxxxxxxx", "DIC_xxxxxxxxxx"]);

function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

function stripSlash(value) {
  return text(value).replace(/\/+$/u, "");
}

export function loadSiteConfigFile(siteRoot) {
  const file = path.join(siteRoot, "site.config.yaml");
  if (!fs.existsSync(file)) return {};
  const parsed = parseYaml(fs.readFileSync(file, "utf8"));
  return parsed && typeof parsed === "object" ? parsed : {};
}

export function pagesRepositoryFrom(config = {}, env = process.env) {
  return text(config?.publish?.repository) || text(env.PAGES_REPOSITORY);
}

function setIf(env, key, value) {
  if (value) env[key] = value;
}

/** Copy public yaml fields onto env. Yaml wins when the field is present. */
export function applySitePublicConfig(siteRoot, env = process.env) {
  const config = loadSiteConfigFile(siteRoot);
  const url = stripSlash(config.url);
  if (url) {
    env.SITE_URL = url;
    env.NEXT_PUBLIC_SITE_URL = url;
  }
  const adminUrl = stripSlash(config.adminUrl);
  if (adminUrl) env.ADMIN_URL = adminUrl;
  const goatcounter = stripSlash(config.goatcounter);
  if (goatcounter) env.NEXT_PUBLIC_GOATCOUNTER = goatcounter;
  const webmention = text(config.webmention?.domain).replace(/^https?:\/\//u, "").replace(/\/+$/u, "");
  if (webmention) env.WEBMENTION_IO_DOMAIN = webmention;

  if (config.giscus === false) {
    env.GISCUS_DISABLED = "1";
    env.GISCUS_REPO = "";
    env.GISCUS_REPO_ID = "";
    env.GISCUS_CATEGORY = "";
    env.GISCUS_CATEGORY_ID = "";
    env.NEXT_PUBLIC_GISCUS_REPO = "";
    env.NEXT_PUBLIC_GISCUS_REPO_ID = "";
    env.NEXT_PUBLIC_GISCUS_CATEGORY = "";
    env.NEXT_PUBLIC_GISCUS_CATEGORY_ID = "";
  } else if (config.giscus && typeof config.giscus === "object") {
    const repo = text(config.giscus.repo);
    const repoId = text(config.giscus.repoId);
    const category = text(config.giscus.category);
    const categoryId = text(config.giscus.categoryId);
    setIf(env, "GISCUS_REPO", repo);
    setIf(env, "NEXT_PUBLIC_GISCUS_REPO", repo);
    setIf(env, "GISCUS_REPO_ID", repoId);
    setIf(env, "NEXT_PUBLIC_GISCUS_REPO_ID", repoId);
    setIf(env, "GISCUS_CATEGORY", category);
    setIf(env, "NEXT_PUBLIC_GISCUS_CATEGORY", category);
    setIf(env, "GISCUS_CATEGORY_ID", categoryId);
    setIf(env, "NEXT_PUBLIC_GISCUS_CATEGORY_ID", categoryId);
  }

  const repository = pagesRepositoryFrom(config, env);
  if (repository) env.PAGES_REPOSITORY = repository;
  return config;
}

export function commentsConfigured(env = process.env) {
  if (env.GISCUS_DISABLED === "1") return true;
  const repo = text(env.GISCUS_REPO || env.NEXT_PUBLIC_GISCUS_REPO);
  const repoId = text(env.GISCUS_REPO_ID || env.NEXT_PUBLIC_GISCUS_REPO_ID);
  const category = text(env.GISCUS_CATEGORY || env.NEXT_PUBLIC_GISCUS_CATEGORY);
  const categoryId = text(env.GISCUS_CATEGORY_ID || env.NEXT_PUBLIC_GISCUS_CATEGORY_ID);
  if (!repo || !repoId || !category || !categoryId) return false;
  if (GISCUS_PLACEHOLDERS.has(repo) || GISCUS_PLACEHOLDERS.has(repoId) || GISCUS_PLACEHOLDERS.has(categoryId)) {
    return false;
  }
  return /^[^/\s]+\/[^/\s]+$/u.test(repo) && repoId.startsWith("R_") && categoryId.startsWith("DIC_");
}
