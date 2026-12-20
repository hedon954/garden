"use client";

import { useId, useState } from "react";

export type PreparedChoiceItem = {
  iconHtml?: string;
  value?: string;
  textHtml?: string;
  label?: string;
  replyHtml?: string;
};

export type PreparedChoiceProps = {
  titleHtml?: string;
  captionHtml?: string;
  items: PreparedChoiceItem[];
  none?: { label: string; replyHtml?: string } | null;
};

function HtmlSpan({ html }: { html: string }) {
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Lean interactive radio card; rich text and icons are pre-rendered on the server. */
export function GardenChoiceClient({ props }: { props: PreparedChoiceProps }) {
  const { items, none, titleHtml, captionHtml } = props;
  const [picked, setPicked] = useState<number | null>(null);
  const base = useId();
  const count = items.length + (none?.label ? 1 : 0);
  const move = (index: number, step: number) => {
    const next = (index + step + count) % count;
    setPicked(next);
    document.getElementById(`${base}-${next}`)?.focus();
  };
  const chosen = picked === null ? null : picked < items.length ? items[picked] : none;
  const replyHtml = chosen?.replyHtml ?? "";
  return (
    <figure className="g-choice">
      {titleHtml ? <p className="g-choice-h" id={`${base}-h`}><HtmlSpan html={titleHtml} /></p> : null}
      <div className="g-choice-group" role="radiogroup" aria-labelledby={titleHtml ? `${base}-h` : undefined}>
        <div className="g-choice-opts" data-n={items.length}>
          {items.map((item, index) => {
            const on = picked === index;
            return (
              <button
                key={index}
                id={`${base}-${index}`}
                type="button"
                role="radio"
                aria-checked={on}
                tabIndex={on || (picked === null && index === 0) ? 0 : -1}
                className="g-choice-opt"
                onClick={() => setPicked(index)}
                onKeyDown={(event) => {
                  if (event.key === "ArrowRight" || event.key === "ArrowDown") { event.preventDefault(); move(index, 1); }
                  if (event.key === "ArrowLeft" || event.key === "ArrowUp") { event.preventDefault(); move(index, -1); }
                }}
              >
                {item.iconHtml ? <span className="g-choice-ic"><span aria-hidden="true" dangerouslySetInnerHTML={{ __html: item.iconHtml }} /></span> : null}
                {item.value != null ? <span className="g-choice-v">{item.value}</span> : null}
                {item.textHtml ? <span className="g-choice-x"><HtmlSpan html={item.textHtml} /></span> : null}
                {item.label ? <span className="g-choice-l"><span className="g-choice-dot" aria-hidden="true" />{item.label}</span> : null}
              </button>
            );
          })}
        </div>
        {none?.label ? (
          <button
            id={`${base}-${items.length}`}
            type="button"
            role="radio"
            aria-checked={picked === items.length}
            tabIndex={picked === items.length ? 0 : -1}
            className="g-choice-none"
            onClick={() => setPicked(items.length)}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight" || event.key === "ArrowDown") { event.preventDefault(); move(items.length, 1); }
              if (event.key === "ArrowLeft" || event.key === "ArrowUp") { event.preventDefault(); move(items.length, -1); }
            }}
          >{none.label}</button>
        ) : null}
      </div>
      {items.some((item) => item.replyHtml) || none?.replyHtml ? (
        <p className="g-choice-reply" aria-live="polite" hidden={!replyHtml}>
          {replyHtml ? <HtmlSpan html={replyHtml} /> : null}
        </p>
      ) : null}
      {captionHtml ? <figcaption><HtmlSpan html={captionHtml} /></figcaption> : null}
    </figure>
  );
}
