// Server Component: renders static Garden blocks (static compose, card, stat, compare,
// timeline, chart, list, file, idea, unknown) purely as HTML on the server with 0 KB client JS.
// Only genuinely interactive blocks (Play/Sandbox, choice, relations) hydrate lean client islands.
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeRaw from "rehype-raw";
import { CheckCircle, XCircle } from "@phosphor-icons/react/ssr";
import { ui, type UiLang } from "../../lib/i18n";
import { readGardenPayload } from "../../lib/remark-garden.mjs";
import { compileUiBlock } from "../../../ui/core/compile.mjs";
import { readPayload } from "../../../ui/core/payload.mjs";
import { hasIcon, iconSvg } from "../../../ui/compose/icons.mjs";
import { renderCompose } from "../../../ui/compose/render.mjs";
import { renderArticleContent } from "../../../ui/garden/article-content.mjs";
import { splitCompareLine } from "../../../ui/garden/compare-line.mjs";
import { sourceIcon } from "../../../ui/garden/source-icon-core.mjs";
import type { Diagnostic, UiPayload } from "../../../ui/react";
import { GardenFile } from "./GardenFile";
import { GardenPlayClient } from "./GardenPlayClient";
import { GardenChoiceClient, type PreparedChoiceItem } from "./GardenChoiceClient";
import { GardenRelationsClient } from "./GardenRelationsClient";
import type { Favicons } from "./favicon";

const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/u, "");

function publicSrc(src: string) {
  if (!BASE_PATH || !src.startsWith("/") || src.startsWith("//") || src.startsWith(`${BASE_PATH}/`)) return src;
  return `${BASE_PATH}${src}`;
}

function richHtml(text: unknown): string {
  return renderArticleContent(String(text ?? ""), { inline: true }) ?? "";
}

function Rich({ text }: { text: string }) {
  return <span dangerouslySetInnerHTML={{ __html: richHtml(text) }} />;
}

function iconMarkup(name: unknown, size: number): string | undefined {
  const key = String(name ?? "");
  if (!hasIcon(key)) return undefined;
  return iconSvg(key).replace('class="g-compose-icon"', `class="g-compose-icon" style="width:${size}px;height:${size}px"`);
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./u, "");
  } catch {
    return "";
  }
}

function ServerSourceMark({ href, icon, favicons }: { href: string; icon?: string; favicons?: Favicons }) {
  const mark = sourceIcon(href, favicons, icon);
  return mark.src
    // eslint-disable-next-line @next/next/no-img-element -- a 14px site icon
    ? <img className="g-src-fav" src={mark.src} alt="" width={14} height={14} decoding="async" aria-hidden="true" />
    : <span className="g-src-ic" aria-hidden="true">{mark.letter}</span>;
}

function SourceChip({ source, favicons }: { source: unknown; favicons?: Favicons }) {
  const list = (Array.isArray(source) ? source : source ? [source] : []).map((item) => {
    if (typeof item === "string") return { url: item, site: hostOf(item) };
    if (item && typeof item === "object" && "url" in item) {
      const url = String((item as { url?: unknown }).url ?? "");
      const site = String((item as { site?: unknown }).site ?? hostOf(url));
      const icon = (item as { icon?: unknown }).icon;
      return { url, site, icon: typeof icon === "string" ? icon : undefined };
    }
    return null;
  }).filter((item): item is { url: string; site: string; icon?: string } => Boolean(item?.url));
  if (!list.length) return null;
  return (
    <span className={list.length > 1 ? "g-srcs is-multi" : "g-srcs"}>
      <a className="g-src ext" href={list[0].url} target="_blank" rel="noopener noreferrer">
        <ServerSourceMark href={list[0].url} icon={list[0].icon} favicons={favicons} />
        <span>{list[0].site}</span>
      </a>
      {list.length > 1 ? <span className="g-src-more">+{list.length - 1}</span> : null}
    </span>
  );
}

const itemsOf = (props: Record<string, unknown>) =>
  (Array.isArray(props.items) ? props.items : []).map((item) => (typeof item === "string" ? { text: item } : (item ?? {}) as Record<string, unknown>));

const textsOf = (value: unknown) => (value == null ? [] : Array.isArray(value) ? value.map(String) : [String(value)]);

function ServerCardItem({ props, row = false, favicons }: { props: Record<string, unknown>; row?: boolean; favicons?: Favicons }) {
  const url = typeof props.url === "string" ? props.url : "";
  const title = String(props.title ?? url);
  const description = typeof props.description === "string" ? props.description : typeof props.text === "string" ? props.text : "";
  const points = Array.isArray(props.points) ? props.points : Array.isArray(props.items) ? props.items : [];
  return (
    <article className={`g-entity${row ? " g-entity-row" : ""}`}>
      {typeof props.image === "string" ? (
        <div className="g-entity-img">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={publicSrc(props.image)} alt={String(props.alt ?? title)} />
        </div>
      ) : null}
      <div className="g-entity-b">
        <h4 className="g-entity-t">{url ? <a className="ext" href={url} target="_blank" rel="noopener noreferrer"><Rich text={title} /></a> : <Rich text={title} />}</h4>
        {typeof props.meta === "string" ? <p className="g-entity-m"><Rich text={props.meta} /></p> : null}
        {description ? <p><Rich text={description} /> <SourceChip source={props.source} favicons={favicons} /></p> : null}
        {typeof props.takeaway === "string" ? <p className="g-entity-k"><Rich text={props.takeaway} /></p> : null}
      </div>
      {points.length ? (
        <ol className="g-entity-list">
          {points.map((point, index) => {
            const item = typeof point === "string" ? { title: point } : point as Record<string, unknown>;
            return (
              <li key={index}>
                <p className="g-entity-lt"><Rich text={String(item.title ?? "")} /></p>
                {typeof item.text === "string" ? <p><Rich text={item.text} /></p> : null}
              </li>
            );
          })}
        </ol>
      ) : null}
    </article>
  );
}

function verdictOf(entry: unknown) {
  if (!entry || typeof entry !== "object") return "";
  const value = String((entry as Record<string, unknown>).verdict ?? "").trim().toLowerCase();
  return value === "good" || value === "bad" ? value : "";
}

function CompareLine({ line }: { line: string }) {
  const split = splitCompareLine(line);
  if (!split) return <p><Rich text={line} /></p>;
  return (
    <p className="g-cmp-line">
      <span className="g-cmp-h"><span className="g-cmp-t"><Rich text={split.title} /></span><span className="g-cmp-sep">{split.separator}</span></span>
      <Rich text={split.text} />
    </p>
  );
}

function chartRows(props: Record<string, unknown>) {
  if (Array.isArray(props.data) && props.data.every((row) => row && typeof row === "object" && "x" in (row as object))) {
    return (props.data as { x: unknown; y: unknown; label?: unknown }[]).map((row) => ({
      x: String(row.x),
      y: Number(row.y) || 0,
      label: String(row.label ?? `${row.y}${props.unit ? ` ${props.unit}` : ""}`),
    }));
  }
  const series = Array.isArray(props.series) ? props.series[0] as { data?: unknown[]; name?: string } : null;
  const values = Array.isArray(series?.data) ? series.data : Array.isArray(props.data) ? props.data : [];
  const labels = Array.isArray(props.x) ? props.x.map(String) : null;
  return values.map((value, index) => ({
    x: labels?.[index] ?? String(index + 1),
    y: Number(value) || 0,
    label: `${value}${props.unit ? ` ${props.unit}` : ""}`,
  }));
}

export function ServerGardenBlock({
  dataPayload,
  lang,
  favicons,
}: {
  dataPayload?: string;
  lang?: UiLang;
  favicons?: Favicons;
}) {
  const t = ui(lang);
  const block = readGardenPayload(dataPayload);
  if (!block) return null;
  if (!block.name) {
    return (
      <aside className="g-idea">
        <p className="g-example-label">{t.ideaLabel}</p>
        <p>{String(block.idea || block.children || "")}</p>
      </aside>
    );
  }
  if (block.error) {
    if (block.name === "compose" && block.error?.code === "compose-uncompiled") {
      return (
        <aside className="g-idea">
          <p className="g-example-label">{t.ideaLabel}</p>
          <p>{String(block.idea || block.children || "")}</p>
        </aside>
      );
    }
    return <p className="g-embed-note">{t.unknownBlock(String(block.name))}</p>;
  }
  const props = (block.props ?? {}) as Record<string, unknown>;
  switch (block.name) {
    case "file":
      return <GardenFile props={props} lang={lang} />;
    case "card":
      if (Array.isArray(props.cards)) {
        return (
          <div className="g-entities">
            {props.cards.map((card, index) => (
              <ServerCardItem key={index} props={(card ?? {}) as Record<string, unknown>} row favicons={favicons} />
            ))}
          </div>
        );
      }
      return <ServerCardItem props={props} favicons={favicons} />;
    case "stat": {
      const items = itemsOf(props).length ? itemsOf(props) : [props];
      const rich = items.some((item) => item.caption || item.source || item.text);
      return (
        <div className={`g-stats${rich ? " g-stats-rich" : ""}`}>
          {items.map((item, index) => (
            <div className="g-stat" key={index}>
              {item.label ? <div className="g-stat-l"><Rich text={String(item.label)} /></div> : null}
              <div className="g-stat-n">
                {String(item.value ?? "")}
                {item.unit ? <small>{String(item.unit)}</small> : null}
              </div>
              {item.caption ? <div className="g-stat-c"><Rich text={String(item.caption)} /></div> : null}
              {item.text || item.source ? <p className="g-stat-t">{item.text ? <Rich text={String(item.text)} /> : null} <SourceChip source={item.source} favicons={favicons} /></p> : null}
            </div>
          ))}
        </div>
      );
    }
    case "compare": {
      const items = Array.isArray(props.items) ? props.items as unknown[] : [];
      if (items.some((entry) => verdictOf(entry))) {
        return (
          <div className="g-verdicts" role="group">
            {items.map((entry, index) => {
              const item = (entry && typeof entry === "object" ? entry : { text: String(entry ?? "") }) as Record<string, unknown>;
              const verdict = verdictOf(item);
              const texts = item.text == null ? [] : Array.isArray(item.text) ? item.text : [item.text];
              return (
                <section className={`g-verdict${verdict ? ` is-${verdict}` : ""}`} key={index}>
                  <h4>
                    {verdict === "good" ? <CheckCircle className="g-ic g-verdict-ic good" size={20} aria-hidden="true" /> : verdict === "bad" ? <XCircle className="g-ic g-verdict-ic bad" size={20} aria-hidden="true" /> : null}
                    <Rich text={String(item.title ?? "")} />
                  </h4>
                  {texts.map((paragraph, paragraphIndex) => <p key={paragraphIndex}><Rich text={String(paragraph)} /></p>)}
                </section>
              );
            })}
          </div>
        );
      }
      return (
        <div className="g-compare" role="group">
          {items.map((entry, index) => {
            if (typeof entry === "string" || typeof entry === "number") {
              return <section className="g-cmp" key={index}><CompareLine line={String(entry)} /></section>;
            }
            if (!entry || typeof entry !== "object") return null;
            const { title, text, verdict: _verdict, ...rest } = entry as Record<string, unknown>;
            void _verdict;
            const texts = text == null ? [] : Array.isArray(text) ? text : [text];
            return (
              <section className="g-cmp" key={index}>
                {title ? <h4><Rich text={String(title)} /></h4> : null}
                {texts.map((paragraph, paragraphIndex) => <p key={paragraphIndex}><Rich text={String(paragraph)} /></p>)}
                {Object.keys(rest).length ? (
                  <dl>
                    {Object.entries(rest).map(([key, value]) => (
                      <span key={key}>
                        <dt><Rich text={key} /></dt>
                        <dd><Rich text={String(value)} /></dd>
                      </span>
                    ))}
                  </dl>
                ) : null}
              </section>
            );
          })}
        </div>
      );
    }
    case "timeline":
      return (
        <figure className="g-timeline">
          {typeof props.title === "string" ? <p className="g-timeline-h"><Rich text={props.title} /></p> : null}
          <ol>
            {itemsOf(props).map((item, index) => (
              <li key={index}>
                {item.date ? <p className="g-tl-d"><Rich text={String(item.date)} /></p> : null}
                <p className="g-tl-t"><Rich text={String(item.title ?? "")} /></p>
                {item.text ? <p className="g-tl-x"><Rich text={String(item.text)} /> <SourceChip source={item.source} favicons={favicons} /></p> : null}
              </li>
            ))}
          </ol>
        </figure>
      );
    case "chart": {
      const rows = chartRows(props);
      const max = Math.max(...rows.map((row) => row.y), 1);
      const title = String(props.title ?? t.chart);
      return (
        <figure className="g-chart" role="group" aria-label={title}>
          {props.title ? <p className="g-chart-t">{title}</p> : null}
          <div className="g-bars" aria-hidden="true">
            {rows.map((row) => (
              <div className="g-bar" key={row.x}>
                <span className="g-bar-k">{row.x}</span>
                <span className="g-bar-track"><span className="g-bar-fill" style={{ width: `${(row.y / max) * 100}%` }} /></span>
                <span className="g-bar-v">{row.label}</span>
              </div>
            ))}
          </div>
          <details className="g-chart-data">
            <summary>{t.dataTable}</summary>
            <table>
              <thead><tr><th>{String(props.xLabel ?? (typeof props.x === "string" ? props.x : t.item))}</th><th>{String(props.yLabel ?? t.value)}</th></tr></thead>
              <tbody>
                {rows.map((row) => <tr key={row.x}><td>{row.x}</td><td>{row.label}</td></tr>)}
              </tbody>
            </table>
          </details>
          {typeof props.caption === "string" ? <figcaption><Rich text={props.caption} /></figcaption> : null}
        </figure>
      );
    }
    case "list": {
      const items = itemsOf(props);
      const titled = items.some((item) => item.title);
      return (
        <figure className={`g-list ${titled ? "g-list-steps" : "g-list-rows"}`}>
          {typeof props.title === "string" ? <p className="g-list-h"><Rich text={props.title} /></p> : null}
          <ul>
            {items.map((item, index) => {
              const svg = iconMarkup(item.icon, titled ? 20 : 17);
              return (
                <li key={index}>
                  <span className="g-list-ic">{svg ? <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} /> : null}</span>
                  <div className="g-list-b">
                    {item.title ? <p className="g-list-t"><Rich text={String(item.title)} /></p> : null}
                    {textsOf(item.text).map((text, textIndex) => <p key={textIndex} className="g-list-x"><Rich text={text} /></p>)}
                  </div>
                </li>
              );
            })}
          </ul>
          {typeof props.caption === "string" ? <figcaption><Rich text={props.caption} /></figcaption> : null}
        </figure>
      );
    }
    case "choice": {
      const items: PreparedChoiceItem[] = itemsOf(props).map((item) => ({
        iconHtml: item.icon ? iconMarkup(item.icon, 26) : undefined,
        value: item.value != null ? String(item.value) : undefined,
        textHtml: item.text ? richHtml(item.text) : undefined,
        label: item.label ? String(item.label) : undefined,
        replyHtml: item.reply ? richHtml(item.reply) : undefined,
      }));
      const rawNone = props.none && typeof props.none === "object" ? (props.none as Record<string, unknown>) : null;
      const none = rawNone && typeof rawNone.label === "string" && rawNone.label
        ? { label: rawNone.label, replyHtml: rawNone.reply ? richHtml(rawNone.reply) : undefined }
        : null;
      return (
        <GardenChoiceClient
          props={{
            titleHtml: typeof props.title === "string" ? richHtml(props.title) : undefined,
            captionHtml: typeof props.caption === "string" ? richHtml(props.caption) : undefined,
            items,
            none,
          }}
        />
      );
    }
    case "relations": {
      const items = itemsOf(props).slice(0, 6).map((item) => {
        const title = String(item.title ?? "");
        return {
          title,
          titleHtml: richHtml(title),
          textHtml: item.text ? richHtml(item.text) : undefined,
        };
      });
      return (
        <GardenRelationsClient
          props={{
            title: typeof props.title === "string" ? props.title : undefined,
            titleHtml: typeof props.title === "string" ? richHtml(props.title) : undefined,
            captionHtml: typeof props.caption === "string" ? richHtml(props.caption) : undefined,
            center: props.center,
            links: props.links,
            edges: props.edges,
            items,
          }}
        />
      );
    }
    case "compose": {
      if (block.mode === "play") {
        const existing = block.payload ? readPayload(JSON.stringify(block.payload)) : null;
        const compiled = existing
          ? { payload: existing as UiPayload, diagnostics: [] as Diagnostic[] }
          : (() => {
              const res = compileUiBlock(typeof block.uiSource === "string" ? block.uiSource : "");
              return { payload: res.payload as UiPayload | null, diagnostics: (res.check.diagnostics ?? []) as Diagnostic[] };
            })();
        return (
          <GardenPlayClient
            id={compiled.payload?.id ?? block.id}
            caption={compiled.payload?.caption ?? (typeof props.caption === "string" ? props.caption : "")}
            payload={compiled.payload}
            diagnostics={compiled.diagnostics}
          />
        );
      }
      const html = renderCompose(props);
      if (!html.includes("<garden-block")) {
        return <div className="g-compose-host" dangerouslySetInnerHTML={{ __html: html }} />;
      }
      const nestedComponents = {
        "garden-block": (nested: { dataPayload?: string; "data-payload"?: string }) => (
          <ServerGardenBlock dataPayload={nested.dataPayload ?? nested["data-payload"]} lang={lang} favicons={favicons} />
        ),
      };
      return (
        <div className="g-compose-host">
          <ReactMarkdown rehypePlugins={[rehypeRaw]} components={nestedComponents as Components}>
            {html}
          </ReactMarkdown>
        </div>
      );
    }
    default:
      return <p className="g-embed-note">{t.unknownBlock(String(block.name))}</p>;
  }
}
