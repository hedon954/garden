"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { goatcounterPath } from "../../ui/garden/goatcounter.mjs";

type GoatCounterApi = {
  count?: (vars?: { path?: string }) => void;
  no_onload?: boolean;
};

function goatcounter(): GoatCounterApi | undefined {
  return (window as Window & { goatcounter?: GoatCounterApi }).goatcounter;
}

function currentPath(fallback: string) {
  const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute("href");
  return goatcounterPath(canonical, fallback);
}

/** Record one GoatCounter visit per client-side navigation, using the canonical path. */
export function GoatCounter() {
  const pathname = usePathname();
  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    const send = () => {
      const api = goatcounter();
      if (!api?.count) return false;
      api.count({ path: currentPath(pathname) });
      return true;
    };
    if (!send()) {
      let tries = 0;
      timer = window.setInterval(() => {
        if (cancelled) return;
        tries += 1;
        if (send() || tries >= 40) window.clearInterval(timer);
      }, 50);
    }
    return () => {
      cancelled = true;
      if (timer) window.clearInterval(timer);
    };
  }, [pathname]);
  return null;
}
