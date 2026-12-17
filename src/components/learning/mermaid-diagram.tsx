"use client";

import { useEffect, useId, useState } from "react";

export function MermaidDiagram({ code }: { code: string }) {
  const rawId = useId();
  const safeId = `lumora-mermaid-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [svg, setSvg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function render() {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "base",
          themeVariables: {
            primaryColor: "#E6F2F2",
            primaryBorderColor: "#0E6E6E",
            primaryTextColor: "#1B1F3B",
            lineColor: "#0E6E6E",
            secondaryColor: "#FDF3E3",
            tertiaryColor: "#FBF8F3",
            fontFamily: "Inter Variable, sans-serif",
          },
        });
        const { svg: rendered } = await mermaid.render(safeId, code);
        if (!cancelled) {
          setSvg(rendered);
          setFailed(false);
        }
      } catch {
        if (!cancelled) {
          setFailed(true);
          setSvg(null);
        }
      }
    }

    render();
    return () => {
      cancelled = true;
    };
  }, [code, safeId]);

  if (failed) {
    return (
      <div
        data-block
        className="my-4 rounded-xl border border-border bg-paper-warm p-4 text-xs"
      >
        <p className="font-semibold text-muted mb-2">
          Diagram couldn&apos;t be rendered
        </p>
        <pre className="overflow-x-auto rounded-lg bg-ink p-3 text-paper text-xs">
          <code>{code}</code>
        </pre>
      </div>
    );
  }

  if (!svg) {
    return (
      <div
        data-block
        className="my-4 h-36 rounded-xl border border-border bg-paper-warm animate-pulse flex items-center justify-center text-xs text-muted"
      >
        Rendering diagram…
      </div>
    );
  }

  return (
    <div
      data-block
      className="my-4 overflow-x-auto rounded-2xl border border-border bg-surface p-4 flex justify-center"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
