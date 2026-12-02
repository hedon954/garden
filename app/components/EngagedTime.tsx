"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { ENGAGED_SECONDS_CAP, engagedSeconds } from "../../ui/garden/engaged-time.mjs";

type Plausible = (event: string, options?: { props?: Record<string, number> }) => void;

function plausible(): Plausible | undefined {
  const fn = (window as Window & { plausible?: Plausible }).plausible;
  return typeof fn === "function" ? fn : undefined;
}

export function EngagedTime() {
  const pathname = usePathname();
  useEffect(() => {
    let remainderMs = 0;
    let total = 0;
    let last = performance.now();
    let timer = 0;
    const send = () => {
      if (total <= 0) return;
      plausible()?.("reading-time", { props: { seconds: total } });
    };
    const tick = () => {
      const now = performance.now();
      const elapsedMs = now - last;
      last = now;
      const next = engagedSeconds({
        visible: document.visibilityState === "visible",
        elapsedMs,
        remainderMs,
        total,
        cap: ENGAGED_SECONDS_CAP,
      });
      remainderMs = next.remainderMs;
      total = next.total;
    };
    const onHidden = () => {
      tick();
      send();
    };
    timer = window.setInterval(tick, 1000);
    const onVisibility = () => {
      if (document.visibilityState === "hidden") onHidden();
      else last = performance.now();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onHidden);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onHidden);
      onHidden();
    };
  }, [pathname]);
  return null;
}
