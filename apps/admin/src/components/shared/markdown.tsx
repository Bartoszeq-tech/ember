"use client";

import ReactMarkdown, { type Components, type Options } from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

/**
 * Renders user-written Markdown (GitHub flavour: tables, task lists, strikethrough, bare links). A single
 * line break stays a line break, the way people type in a text box.
 * Raw HTML in the text is shown as text, never run. Links open in a new tab.
 */
const components: Components = {
  a: ({ node: _node, className, ...props }) => (
    <a {...props} target="_blank" rel="noopener noreferrer" className={cn("font-medium text-primary underline underline-offset-2 hover:text-primary/80", className)} />
  ),
  // eslint-disable-next-line @next/next/no-img-element
  img: ({ node: _node, alt, src, ...props }) => (
    <a href={typeof src === "string" ? src : undefined} target="_blank" rel="noopener noreferrer" className="my-2 block w-fit">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img {...props} src={typeof src === "string" ? src : undefined} alt={alt ?? ""} loading="lazy" className="max-h-96 max-w-full rounded-lg border bg-muted object-contain" />
    </a>
  ),
  h1: ({ node: _node, ...props }) => <h1 {...props} className="mt-4 mb-2 font-heading text-lg font-semibold first:mt-0" />,
  h2: ({ node: _node, ...props }) => <h2 {...props} className="mt-4 mb-2 font-heading text-base font-semibold first:mt-0" />,
  h3: ({ node: _node, ...props }) => <h3 {...props} className="mt-3 mb-1.5 text-sm font-semibold first:mt-0" />,
  p: ({ node: _node, ...props }) => <p {...props} className="my-2 first:mt-0 last:mb-0" />,
  ul: ({ node: _node, className, ...props }) => (
    <ul {...props} className={cn("my-2 list-disc space-y-1 pl-5", className?.includes("contains-task-list") && "list-none pl-1", className)} />
  ),
  ol: ({ node: _node, ...props }) => <ol {...props} className="my-2 list-decimal space-y-1 pl-5" />,
  li: ({ node: _node, ...props }) => <li {...props} className="[&>input]:mr-1.5 [&>input]:align-middle" />,
  blockquote: ({ node: _node, ...props }) => <blockquote {...props} className="my-2 border-l-3 pl-3 text-muted-foreground" />,
  hr: () => <hr className="my-4" />,
  code: ({ node: _node, className, ...props }) => (
    <code {...props} className={cn("rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]", className?.startsWith("language-") && "bg-transparent p-0", className)} />
  ),
  pre: ({ node: _node, ...props }) => <pre {...props} className="my-2 overflow-x-auto rounded-lg bg-muted p-3 text-xs" />,
  table: ({ node: _node, ...props }) => (
    <div className="my-2 overflow-x-auto">
      <table {...props} className="w-full border-collapse text-sm [&_td]:border [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:bg-muted [&_th]:px-2 [&_th]:py-1 [&_th]:text-left" />
    </div>
  ),
};

export function Markdown({ children, className, rehypePlugins }: { children: string; className?: string; rehypePlugins?: Options["rehypePlugins"] }) {
  return (
    <div className={cn("text-sm leading-relaxed wrap-anywhere", className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]} rehypePlugins={rehypePlugins} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
