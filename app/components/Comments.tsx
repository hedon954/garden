import { ChatCircle, GithubLogo } from "@phosphor-icons/react/ssr";
import { giscusDiscussionTerm } from "../../ui/garden/article-canonical.mjs";
import { readGiscusConfig } from "../lib/giscus-config";
import { GiscusComments } from "./GiscusComments";
import { ui } from "../lib/i18n";

export function Comments({ slug, canonicalUrl }: { slug: string; canonicalUrl: string }) {
  const config = readGiscusConfig();
  const t = ui();
  const term = giscusDiscussionTerm(canonicalUrl);

  return (
    <section className="comments" aria-labelledby={`comments-heading-${slug}`}>
      <div className="comments-heading">
        <ChatCircle size={23} />
        <div>
          <h2 id={`comments-heading-${slug}`}>{t.comments}</h2>
          <p>
            {config ? t.commentsSummaryReady : t.commentsSummaryUnconfigured}
          </p>
        </div>
      </div>

      {config ? (
        <GiscusComments term={term} config={config} />
      ) : (
        <div className="integration-notice">
          <GithubLogo size={20} weight="fill" />
          <p>
            {t.commentsSetupBefore}{" "}
            <a href={t.commentsGiscusGuideUrl} target="_blank" rel="noreferrer">
              Giscus
            </a>
            {t.commentsSetupMiddle}
            <code>site.config.yaml</code>
            {t.commentsSetupEnd}
          </p>
        </div>
      )}
    </section>
  );
}
