import { useId, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, TextareaHTMLAttributes } from "react";
import FormattedText from "./FormattedText";

/**
 * An admin text box with a formatting toolbar and a preview. It writes
 * the Markdown + $math$ that FormattedText shows on the site, so it is a
 * drop-in for a plain <textarea>: same value / onChange / rows / etc.
 *
 * `inline` is for text shown on one line (the site banner): it keeps
 * only the buttons whose formatting survives there.
 */

type Props = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  value: string;
  inline?: boolean;
  /** Matches FormattedText's allowLinks for where this text is shown. */
  allowLinks?: boolean;
};

type Action =
  | { kind: "wrap"; before: string; after: string; placeholder: string }
  | { kind: "line"; prefix: string | ((i: number) => string); placeholder: string }
  | { kind: "link" };

interface Tool {
  label: string;
  title: string;
  action: Action;
  block?: boolean;
  link?: boolean;
  style?: CSSProperties;
}

const TOOLS: Tool[] = [
  { label: "B", title: "Bold (Ctrl+B)", action: { kind: "wrap", before: "**", after: "**", placeholder: "bold text" }, style: { fontWeight: 700 } },
  { label: "I", title: "Italic (Ctrl+I)", action: { kind: "wrap", before: "*", after: "*", placeholder: "italic text" }, style: { fontStyle: "italic" } },
  { label: "S", title: "Strikethrough", action: { kind: "wrap", before: "~~", after: "~~", placeholder: "struck text" }, style: { textDecoration: "line-through" } },
  { label: "H", title: "Heading", action: { kind: "line", prefix: "### ", placeholder: "Heading" }, block: true },
  { label: "• List", title: "Bulleted list", action: { kind: "line", prefix: "- ", placeholder: "List item" }, block: true },
  { label: "1. List", title: "Numbered list", action: { kind: "line", prefix: (i) => `${i + 1}. `, placeholder: "List item" }, block: true },
  { label: "Link", title: "Link (Ctrl+K)", action: { kind: "link" }, link: true },
  { label: "∑ Math", title: "Math, typeset like LaTeX", action: { kind: "wrap", before: "$", after: "$", placeholder: "x^2" } },
];

/** Replace the selection so the browser's undo (Ctrl+Z) still works and
 *  React's onChange fires as if the admin had typed it. */
function replaceSelection(el: HTMLTextAreaElement, text: string, selectFrom: number, selectTo: number) {
  el.focus();
  const start = el.selectionStart;
  const ok = document.execCommand?.("insertText", false, text);
  if (!ok) {
    const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
    setter?.call(el, el.value.slice(0, start) + text + el.value.slice(el.selectionEnd));
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }
  el.setSelectionRange(start + selectFrom, start + selectTo);
}

function apply(el: HTMLTextAreaElement, action: Action) {
  const { selectionStart: start, selectionEnd: end, value } = el;
  const selected = value.slice(start, end);

  if (action.kind === "wrap") {
    const inner = selected || action.placeholder;
    replaceSelection(el, action.before + inner + action.after, action.before.length, action.before.length + inner.length);
    return;
  }

  if (action.kind === "link") {
    const label = selected || "link text";
    const text = `[${label}](https://)`;
    // Leave "https://" selected-after so the admin can paste the address.
    const urlStart = label.length + 3;
    replaceSelection(el, text, urlStart, urlStart + "https://".length);
    return;
  }

  // Line formats apply to every line the selection touches.
  const lineStart = value.lastIndexOf("\n", start - 1) + 1;
  const nextBreak = value.indexOf("\n", end);
  const lineEnd = nextBreak === -1 ? value.length : nextBreak;
  el.setSelectionRange(lineStart, lineEnd);
  const lines = (value.slice(lineStart, lineEnd) || action.placeholder).split("\n");
  const prefixed = lines
    .map((line, i) => (typeof action.prefix === "function" ? action.prefix(i) : action.prefix) + line)
    .join("\n");
  replaceSelection(el, prefixed, 0, prefixed.length);
}

export default function FormattingTextarea({ inline = false, allowLinks = true, className, onKeyDown, ...props }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [previewing, setPreviewing] = useState(false);
  const helpId = useId();
  const tools = TOOLS.filter((t) => !(inline && t.block) && !(t.link && !allowLinks));

  function run(action: Action) {
    if (ref.current) apply(ref.current, action);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    onKeyDown?.(e);
    if (e.defaultPrevented || !(e.ctrlKey || e.metaKey)) return;
    const key = e.key.toLowerCase();
    const tool =
      key === "b" ? TOOLS[0] : key === "i" ? TOOLS[1] : key === "k" && allowLinks ? TOOLS[6] : null;
    if (tool) {
      e.preventDefault();
      run(tool.action);
    }
  }

  return (
    <div className="formatting-textarea">
      <div className="formatting-toolbar" role="toolbar" aria-label="Text formatting">
        {tools.map((t) => (
          <button
            key={t.title}
            type="button"
            className="formatting-tool"
            title={t.title}
            aria-label={t.title}
            style={t.style}
            disabled={previewing}
            // Keep the textarea's selection when the button is clicked.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => run(t.action)}
          >
            {t.label}
          </button>
        ))}
        <button
          type="button"
          className={`formatting-tool formatting-preview-toggle${previewing ? " is-active" : ""}`}
          aria-pressed={previewing}
          onClick={() => setPreviewing((p) => !p)}
        >
          {previewing ? "Edit" : "Preview"}
        </button>
      </div>
      {previewing ? (
        <div className="formatting-preview">
          {props.value.trim() ? (
            <FormattedText text={props.value} inline={inline} allowLinks={allowLinks} />
          ) : (
            <span className="formatting-preview-empty">Nothing to preview yet.</span>
          )}
        </div>
      ) : (
        <textarea
          ref={ref}
          className={className}
          aria-describedby={helpId}
          onKeyDown={handleKeyDown}
          {...props}
        />
      )}
      <p className="formatting-help" id={helpId}>
        {inline
          ? "**bold**, *italic*, $math$"
          : "**bold**, *italic*, - list, 1. list, ### heading, [link](https://…), $math$ or $$display math$$"}
        {allowLinks && inline ? ", [link](https://…)" : ""}. Type \$ for a dollar sign.
      </p>
    </div>
  );
}
