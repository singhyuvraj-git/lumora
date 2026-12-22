"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Sparkles } from "lucide-react";
import { DoubtPanel, type DoubtPanelRequest } from "./doubt-panel";

interface SelectableContentProps {
  source: { type: "lesson" | "material" | "document"; id: string };
  topicHint?: string;
  children: React.ReactNode;
}

interface FloatingTrigger {
  top: number;
  left: number;
  selectedText: string;
  surroundingText: string;
  heading?: string;
}

function extractContextAroundNode(
  container: HTMLElement,
  anchorNode: Node | null
): { surroundingText: string; heading?: string } {
  const el =
    anchorNode instanceof HTMLElement
      ? anchorNode
      : anchorNode?.parentElement ?? null;
  const block = el?.closest("[data-block]") as HTMLElement | null;

  const blocks = Array.from(
    container.querySelectorAll<HTMLElement>("[data-block]")
  );
  const idx = block ? blocks.indexOf(block) : -1;

  let surrounding = "";
  if (idx >= 0) {
    const slice = blocks.slice(Math.max(0, idx - 1), idx + 2);
    surrounding = slice.map((b) => b.innerText.trim()).join("\n\n");
  } else {
    surrounding = container.innerText.slice(0, 1800);
  }

  let heading: string | undefined;
  if (idx >= 0) {
    for (let i = idx; i >= 0; i--) {
      const tag = blocks[i].tagName;
      if (tag === "H1" || tag === "H2" || tag === "H3") {
        heading = blocks[i].innerText.trim();
        break;
      }
    }
  }

  return {
    surroundingText: surrounding.slice(0, 3000),
    heading,
  };
}

export function SelectableContent({
  source,
  topicHint,
  children,
}: SelectableContentProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [trigger, setTrigger] = useState<FloatingTrigger | null>(null);
  const [hoveredBlock, setHoveredBlock] = useState<{
    top: number;
    left: number;
    text: string;
    surroundingText: string;
    heading?: string;
  } | null>(null);
  const [activeRequest, setActiveRequest] = useState<DoubtPanelRequest | null>(
    null
  );

  const evaluateSelection = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || sel.rangeCount === 0) {
      setTrigger(null);
      return;
    }

    const text = sel.toString().trim();
    if (text.length < 3 || text.length > 1000) {
      setTrigger(null);
      return;
    }

    const range = sel.getRangeAt(0);
    if (!container.contains(range.commonAncestorContainer)) {
      setTrigger(null);
      return;
    }

    const rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      setTrigger(null);
      return;
    }

    const { surroundingText, heading } = extractContextAroundNode(
      container,
      range.startContainer
    );

    const top = Math.max(12, rect.top - 42);
    const left = Math.min(
      window.innerWidth - 150,
      Math.max(12, rect.left + rect.width / 2 - 64)
    );

    setTrigger({
      top,
      left,
      selectedText: text,
      surroundingText,
      heading,
    });
  }, []);

  useEffect(() => {
    const onSelectionChange = () => {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) {
        setTrigger(null);
      }
    };
    document.addEventListener("selectionchange", onSelectionChange);
    return () =>
      document.removeEventListener("selectionchange", onSelectionChange);
  }, []);

  function handleMouseMove(e: React.MouseEvent) {
    const container = containerRef.current;
    if (!container || trigger) return;
    const target = e.target as HTMLElement | null;
    const block = target?.closest("[data-block]") as HTMLElement | null;
    if (!block || !container.contains(block)) {
      setHoveredBlock(null);
      return;
    }
    const text = block.innerText.trim();
    if (text.length < 12) {
      setHoveredBlock(null);
      return;
    }
    const rect = block.getBoundingClientRect();
    const { surroundingText, heading } = extractContextAroundNode(
      container,
      block
    );
    setHoveredBlock({
      top: rect.top + 2,
      left: Math.min(window.innerWidth - 44, rect.right + 6),
      text: text.slice(0, 500),
      surroundingText,
      heading,
    });
  }

  return (
    <div
      ref={containerRef}
      onMouseUp={() => setTimeout(evaluateSelection, 10)}
      onKeyUp={() => setTimeout(evaluateSelection, 10)}
      onTouchEnd={() => setTimeout(evaluateSelection, 60)}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setHoveredBlock(null)}
      className="relative"
    >
      {children}

      {/* Floating text-selection "Explain this" button */}
      {typeof document !== "undefined" &&
        !activeRequest &&
        trigger &&
        createPortal(
          <button
            type="button"
            data-explain-trigger
            data-testid="explain-this-btn"
            style={{ top: trigger.top, left: trigger.left }}
            onMouseDown={(e) => {
              // Prevent clearing selection before click fires
              e.preventDefault();
            }}
            onClick={() => {
              setActiveRequest({
                source,
                selectedText: trigger.selectedText,
                surroundingText: trigger.surroundingText,
                heading: trigger.heading,
                topicHint,
              });
              setTrigger(null);
              window.getSelection()?.removeAllRanges();
            }}
            className="fixed z-50 inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-xs font-semibold text-paper shadow-lg hover:bg-teal hover:text-teal-fg transition-colors cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-saffron" />
            Explain this
          </button>,
          document.body
        )}

      {/* Subtle paragraph-gutter affordance */}
      {typeof document !== "undefined" &&
        !trigger &&
        hoveredBlock &&
        createPortal(
          <button
            type="button"
            data-explain-trigger
            title="Explain this paragraph"
            aria-label="Explain this paragraph"
            style={{ top: hoveredBlock.top, left: hoveredBlock.left }}
            onClick={() => {
              setActiveRequest({
                source,
                selectedText: hoveredBlock.text,
                surroundingText: hoveredBlock.surroundingText,
                heading: hoveredBlock.heading,
                topicHint,
              });
              setHoveredBlock(null);
            }}
            className="fixed z-40 hidden md:flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface text-teal shadow-sm hover:bg-teal-soft transition-colors cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
          </button>,
          document.body
        )}

      {activeRequest && (
        <DoubtPanel
          request={activeRequest}
          onClose={() => setActiveRequest(null)}
        />
      )}
    </div>
  );
}
