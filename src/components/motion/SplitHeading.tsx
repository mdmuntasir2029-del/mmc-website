import { motion, useReducedMotion } from "framer-motion";
import { Fragment } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { DUR, EASE_OUT_LUXE, easedStagger } from "./motionTokens";

export interface HeadingPart {
  text: string;
  /** Renders the words in the italic accent (the one emphasis per heading). */
  accent?: boolean;
  /** Makes this part one link (to a route in the site). */
  to?: string;
}

type Tag = "h1" | "h2" | "p";

/**
 * A heading whose words rise out of a mask, one wave from left to right.
 * The words are the lead of their moment; nothing else in the heading
 * moves. `trigger="load"` plays on mount (heroes), `"view"` plays once
 * the heading scrolls into view (section titles further down a page).
 *
 * Screen readers get the plain sentence via aria-label; the split spans
 * are aria-hidden so they aren't read word by word.
 */
export default function SplitHeading({
  as = "h2",
  parts,
  className,
  delay = 0,
  trigger = "view",
  children,
}: {
  as?: Tag;
  parts: HeadingPart[];
  className?: string;
  delay?: number;
  trigger?: "load" | "view";
  children?: ReactNode;
}) {
  const reduce = useReducedMotion();
  const label = parts.map((p) => p.text).join(" ").replace(/\s+/g, " ").trim();
  const Comp = motion[as];

  let wordIndex = 0;
  const groups = parts.map((part, pi) => ({
    part,
    key: pi,
    words: part.text
      .trim()
      .split(/\s+/)
      .map((w, wi) => ({ w, accent: !!part.accent, key: `${pi}-${wi}`, i: wordIndex++ })),
  }));

  const play = trigger === "load" ? { animate: "shown" } : { whileInView: "shown", viewport: { once: true, margin: "0px 0px -12% 0px" } };

  return (
    <Comp className={`split-heading ${className ?? ""}`.trim()} aria-label={label} initial="hidden" {...play}>
      {groups.map(({ part, key: groupKey, words }) => {
        const rendered = words.map(({ w, accent, key, i }) => (
        <Fragment key={key}>
        <span className="split-word" aria-hidden="true">
          <motion.span
            className={accent ? "split-word-inner is-accent" : "split-word-inner"}
            variants={{
              hidden: reduce ? { opacity: 0 } : { y: "108%", opacity: 0 },
              shown: {
                y: "0%",
                opacity: 1,
                transition: {
                  duration: reduce ? 0.3 : DUR.lead,
                  ease: EASE_OUT_LUXE,
                  delay: reduce ? 0 : delay + easedStagger(i),
                },
              },
            }}
          >
            {w}
          </motion.span>
        </span>{" "}
        </Fragment>
        ));
        // The words themselves are aria-hidden (the heading reads as one
        // sentence), so the link carries its own accessible name.
        return part.to ? (
          <Fragment key={groupKey}>
            <Link to={part.to} className="split-link" aria-label={part.text.trim()}>
              {rendered}
            </Link>{" "}
          </Fragment>
        ) : (
          <Fragment key={groupKey}>{rendered}</Fragment>
        );
      })}
      {children}
    </Comp>
  );
}
