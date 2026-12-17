"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { MermaidDiagram } from "./mermaid-diagram";
import { cn } from "@/lib/utils";

export function MarkdownContent({
  markdown,
  className,
}: {
  markdown: string;
  className?: string;
}) {
  return (
    <div className={cn("lumora-prose", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          h2: ({ children, ...props }) => (
            <h2 data-block {...props}>
              {children}
            </h2>
          ),
          h3: ({ children, ...props }) => (
            <h3 data-block {...props}>
              {children}
            </h3>
          ),
          p: ({ children, ...props }) => (
            <p data-block {...props}>
              {children}
            </p>
          ),
          blockquote: ({ children, ...props }) => (
            <blockquote data-block {...props}>
              {children}
            </blockquote>
          ),
          li: ({ children, ...props }) => (
            <li data-block {...props}>
              {children}
            </li>
          ),
          pre: ({ children, ...props }) => {
            // Detect ```mermaid fenced block
            const child = Array.isArray(children) ? children[0] : children;
            if (
              child &&
              typeof child === "object" &&
              "props" in child &&
              typeof child.props?.className === "string" &&
              child.props.className.includes("language-mermaid")
            ) {
              const codeText = String(child.props.children ?? "").trim();
              return <MermaidDiagram code={codeText} />;
            }
            return (
              <pre data-block {...props}>
                {children}
              </pre>
            );
          },
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
