import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";

/**
 * Renders a note's markdown body.
 */
export function MarkdownBody({ content }: { content: string }) {
  return (
    <div
      className="
        prose prose-invert max-w-none
        prose-headings:font-medium prose-headings:text-foreground
        prose-p:text-foreground/75 prose-p:leading-relaxed
        prose-li:text-foreground/75
        prose-strong:text-foreground
        prose-a:text-[#3B82F6] prose-a:no-underline hover:prose-a:underline
        prose-blockquote:border-l-white/15 prose-blockquote:text-foreground/60
        prose-hr:border-white/10
        prose-code:rounded-md prose-code:bg-white/[0.06] prose-code:px-1.5 prose-code:py-0.5 prose-code:text-[13px] prose-code:font-normal prose-code:before:content-none prose-code:after:content-none
        prose-pre:rounded-lg prose-pre:border prose-pre:border-white/10 prose-pre:bg-white/[0.03]
      "
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
