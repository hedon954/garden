"use client";

import { useUi, useUiLang } from "../UiLang";
import { RuntimeLangProvider, UiErrorCard, UiFigure, type Diagnostic, type UiPayload } from "../../../ui/react";
import { FullscreenFrame } from "./chrome";
import { PlayScene } from "./PlayScene";

/**
 * Lean Play/Sandbox reader island. Receives a pre-compiled payload from the
 * server, so reading pages never pull compileUiBlock (acorn/yaml/unified) or
 * react-markdown into the browser bundle.
 */
export function GardenPlayClient({
  id,
  caption,
  payload,
  diagnostics,
}: {
  id?: string | null;
  caption?: string | null;
  payload: UiPayload | null;
  diagnostics?: Diagnostic[];
}) {
  const t = useUi();
  const lang = useUiLang();
  const label = String(payload?.caption ?? caption ?? t.interactive);
  if (!payload) {
    return (
      <RuntimeLangProvider lang={lang}>
        <UiErrorCard
          id={String(id ?? "")}
          caption={String(caption ?? "")}
          diagnostics={diagnostics ?? []}
        />
      </RuntimeLangProvider>
    );
  }
  return (
    <RuntimeLangProvider lang={lang}>
      <FullscreenFrame label={label}>
        <div className="g-play">
          <UiFigure payload={payload} host={{ renderScene: (_source, html) => <PlayScene html={html ?? ""} /> }} />
        </div>
      </FullscreenFrame>
    </RuntimeLangProvider>
  );
}
