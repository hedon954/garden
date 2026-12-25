"use client";

import { useEffect, useId, useState } from "react";
import { renderGardenMermaid } from "../../ui/garden/mermaid-render.mjs";

export function MermaidDiagram({ source }: { source: string }) {
  const reactId = useId();
  const [svg, setSvg] = useState("");
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    const sync = () => setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    const draw = async () => {
      setSvg("");
      try {
        const id = `mermaid-${reactId.replaceAll(":", "")}-${theme}`;
        const result = await renderGardenMermaid(source, { id, dark: theme === "dark" });
        if (active) setSvg(result.svg);
      } catch {
        if (active) setSvg("");
      }
    };
    void draw();
    return () => {
      active = false;
    };
  }, [reactId, source, theme]);

  return (
    <figure
      className={`g-mermaid mermaid-block language-mermaid${svg ? " ok" : ""}`}
      data-g="mermaid"
      data-mermaid-theme="a2"
    >
      {svg ? <div className="g-mermaid-out mermaid-svg" dangerouslySetInnerHTML={{ __html: svg }} /> : null}
      <pre className="code mermaid-src">
        <code>{source}</code>
      </pre>
    </figure>
  );
}
