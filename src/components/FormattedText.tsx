import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

/**
 * Shows text written in the admin panel with its formatting: Markdown
 * (**bold**, *italic*, lists, headings, links, tables) plus math in $...$
 * or $$...$$, typeset by KaTeX. A single line break stays a line break, so
 * text written before formatting existed looks the same as it did.
 *
 * Safe for anything an admin types: react-markdown never renders raw HTML
 * and drops javascript: links, and images aren't allowed at all.
 *
 * `inline` is for one-line places (the site banner, table cells): only
 * bold, italic, strikethrough, code, links and math survive; paragraphs,
 * lists and headings are flattened into plain running text.
 */

const BLOCK_ELEMENTS = [
  "p", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "blockquote",
  "pre", "table", "thead", "tbody", "tr", "th", "td", "hr",
];

function isExternal(href: string | undefined): boolean {
  return !!href && /^https?:\/\//i.test(href) && !href.startsWith(window.location.origin);
}

const components: Components = {
  // Headings stay small: they sit inside cards and panels, under the
  // page's own headings.
  h1: ({ node: _node, ...props }) => <h3 {...props} />,
  h2: ({ node: _node, ...props }) => <h3 {...props} />,
  h3: ({ node: _node, ...props }) => <h4 {...props} />,
  h4: ({ node: _node, ...props }) => <h4 {...props} />,
  h5: ({ node: _node, ...props }) => <h4 {...props} />,
  h6: ({ node: _node, ...props }) => <h4 {...props} />,
  a: ({ node: _node, href, ...props }) =>
    isExternal(href) ? (
      <a href={href} target="_blank" rel="noopener noreferrer" {...props} />
    ) : (
      <a href={href} {...props} />
    ),
};

interface Props {
  text: string | null | undefined;
  /** One line, inline formatting only. */
  inline?: boolean;
  /** Set false when the text already sits inside a link (a link can't
   *  hold another link); links then show as plain text. */
  allowLinks?: boolean;
  className?: string;
}

export default function FormattedText({ text, inline = false, allowLinks = true, className }: Props) {
  if (!text) return null;
  const disallowed = ["img", ...(inline ? BLOCK_ELEMENTS : []), ...(allowLinks ? [] : ["a"])];
  const markdown = (
    <Markdown
      remarkPlugins={[remarkGfm, remarkMath, ...(inline ? [] : [remarkBreaks])]}
      rehypePlugins={[[rehypeKatex, { throwOnError: false, strict: false }]]}
      disallowedElements={disallowed}
      unwrapDisallowed
      components={components}
    >
      {text}
    </Markdown>
  );
  const cls = `formatted-text${inline ? " formatted-text--inline" : ""}${className ? ` ${className}` : ""}`;
  return inline ? <span className={cls}>{markdown}</span> : <div className={cls}>{markdown}</div>;
}
