import { siteConfig } from "../site.config";

export type GiscusConfig = {
  repo: string;
  repoId: string;
  category: string;
  categoryId: string;
};

const PLACEHOLDERS = new Set([
  "owner/repository",
  "R_xxxxxxxxxx",
  "DIC_xxxxxxxxxx",
]);

function configuredValue(
  env: Record<string, string | undefined>,
  primary: string,
  fallback: string,
) {
  const value = (env[primary] ?? env[fallback] ?? "").trim();
  if (!value || PLACEHOLDERS.has(value)) return undefined;
  return value;
}

export function readGiscusConfig(
  env: Record<string, string | undefined> = process.env,
): GiscusConfig | undefined {
  if (siteConfig.giscus === false) return undefined;
  const fromYaml = siteConfig.giscus && typeof siteConfig.giscus === "object" ? siteConfig.giscus : undefined;
  const repo = configuredValue(
    { GISCUS_REPO: fromYaml?.repo ?? env.GISCUS_REPO, NEXT_PUBLIC_GISCUS_REPO: env.NEXT_PUBLIC_GISCUS_REPO },
    "GISCUS_REPO",
    "NEXT_PUBLIC_GISCUS_REPO",
  );
  const repoId = configuredValue(
    { GISCUS_REPO_ID: fromYaml?.repoId ?? env.GISCUS_REPO_ID, NEXT_PUBLIC_GISCUS_REPO_ID: env.NEXT_PUBLIC_GISCUS_REPO_ID },
    "GISCUS_REPO_ID",
    "NEXT_PUBLIC_GISCUS_REPO_ID",
  );
  const category = configuredValue(
    { GISCUS_CATEGORY: fromYaml?.category ?? env.GISCUS_CATEGORY, NEXT_PUBLIC_GISCUS_CATEGORY: env.NEXT_PUBLIC_GISCUS_CATEGORY },
    "GISCUS_CATEGORY",
    "NEXT_PUBLIC_GISCUS_CATEGORY",
  );
  const categoryId = configuredValue(
    {
      GISCUS_CATEGORY_ID: fromYaml?.categoryId ?? env.GISCUS_CATEGORY_ID,
      NEXT_PUBLIC_GISCUS_CATEGORY_ID: env.NEXT_PUBLIC_GISCUS_CATEGORY_ID,
    },
    "GISCUS_CATEGORY_ID",
    "NEXT_PUBLIC_GISCUS_CATEGORY_ID",
  );
  if (!repo || !repoId || !category || !categoryId) return undefined;
  if (!/^[^/\s]+\/[^/\s]+$/.test(repo)) return undefined;
  if (!repoId.startsWith("R_") || !categoryId.startsWith("DIC_")) return undefined;
  return { repo, repoId, category, categoryId };
}
