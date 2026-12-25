"use client";

import { usePathname } from "next/navigation";
import { gardenMode } from "@garden/site-config";
import { inAppPath, isHandbookPath, routeLang, ui } from "../lib/i18n";
import { DocsHeader } from "./DocsHeader";
import { NavigationFeedback } from "./NavigationFeedback";
import { ComposeExport } from "./ComposeExport";
import { GoatCounter } from "./GoatCounter";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

export function SiteChrome({
  children,
  docsMode = false,
  goatcounter = false,
}: {
  children: React.ReactNode;
  docsMode?: boolean;
  goatcounter?: boolean;
}) {
  const pathname = usePathname();
  const isDocs = docsMode || gardenMode === "docs";
  const lang = routeLang(pathname);
  const skip = (
    <a className="skip-link" href="#main-content">
      {ui(lang).skipToContent}
    </a>
  );
  if (!isDocs && inAppPath(pathname).startsWith("/admin")) return <>{skip}{children}</>;

  return (
    <>
      <NavigationFeedback />
      <ComposeExport lang={lang} />
      {goatcounter ? <GoatCounter /> : null}
      {skip}
      {isDocs ? <DocsHeader /> : <SiteHeader />}
      <div id="main-content">{children}</div>
      <SiteFooter docs={isDocs || isHandbookPath(pathname)} lang={lang} />
    </>
  );
}
