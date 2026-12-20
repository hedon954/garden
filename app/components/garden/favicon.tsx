"use client";

import { createContext, useContext, type ReactNode } from "react";
import { sourceIcon } from "../../../ui/garden/source-icon-core.mjs";

/** The site's mark: its build-time favicon, else the registrable domain's first letter. */
export type Favicons = Record<string, { file?: string } | string>;
const FaviconContext = createContext<Favicons>({});

/** The build-time favicons, handed down from the server so client blocks match inline links. */
export function FaviconProvider({ favicons, children }: { favicons?: Favicons; children: ReactNode }) {
  return <FaviconContext.Provider value={favicons ?? {}}>{children}</FaviconContext.Provider>;
}

export function SourceMark({ href, icon }: { href: string; icon?: string }) {
  const mark = sourceIcon(href, useContext(FaviconContext), icon);
  return mark.src
    ? <img className="g-src-fav" src={mark.src} alt="" width={14} height={14} decoding="async" aria-hidden="true" />
    : <span className="g-src-ic" aria-hidden="true">{mark.letter}</span>;
}
