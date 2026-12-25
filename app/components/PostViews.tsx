"use client";

import { useEffect, useState } from "react";
import {
  goatcounterCountText,
  goatcounterCounterJsonUrl,
  goatcounterEndpoint,
  goatcounterPath,
} from "../../ui/garden/goatcounter.mjs";
import { siteConfig } from "../site.config";
import { ui } from "../lib/i18n";

/** Show GoatCounter's public visit count for this article. Hidden until a count arrives. */
export function PostViews({ canonicalUrl, pathname }: { canonicalUrl: string; pathname: string }) {
  const endpoint = goatcounterEndpoint(siteConfig.goatcounter ?? process.env.NEXT_PUBLIC_GOATCOUNTER);
  const path = goatcounterPath(canonicalUrl, pathname);
  const [count, setCount] = useState("");

  useEffect(() => {
    if (!endpoint) return;
    let active = true;
    const url = goatcounterCounterJsonUrl(endpoint, path);
    fetch(url)
      .then((response) => response.json().catch(() => null))
      .then((payload) => {
        if (!active) return;
        setCount(goatcounterCountText(payload));
      })
      .catch(() => {
        if (active) setCount("");
      });
    return () => {
      active = false;
    };
  }, [endpoint, path]);

  if (!endpoint || !count) return null;
  return <li className="post-views">{ui().visitCount(count)}</li>;
}
