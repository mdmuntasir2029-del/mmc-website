import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import type { MotionValue } from "framer-motion";
import { useRef } from "react";

export interface ScrubPart {
  text: string;
  accent?: boolean;
}

function Word({
  children,
  progress,
  range,
  accent,
}: {
  children: string;
  progress: MotionValue<number>;
  range: [number, number];
  accent: boolean;
}) {
  const opacity = useTransform(progress, range, [0.16, 1]);
  return (
    <motion.span className={accent ? "scrub-word is-accent" : "scrub-word"} style={{ opacity }}>
      {children}
    </motion.span>
  );
}

/**
 * Scroll moment: a statement that lights up word by word as it's read.
 * The words keep their place (only opacity changes), so it never moves
 * text with the scroll. The progress window runs from the paragraph's
 * top reaching 80% of the screen to its bottom reaching 45%: the last
 * word is lit while the paragraph is still comfortably mid-screen.
 *
 * Under reduced motion, it's plain fully-lit text.
 */
export default function WordScrub({ parts, className }: { parts: ScrubPart[]; className?: string }) {
  const ref = useRef<HTMLParagraphElement | null>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.8", "end 0.45"] });

  const words = parts.flatMap((p) => p.text.trim().split(/\s+/).map((w) => ({ w, accent: !!p.accent })));
  const label = words.map((x) => x.w).join(" ");

  if (reduce) {
    return (
      <p ref={ref} className={`word-scrub ${className ?? ""}`.trim()}>
        {parts.map((p, i) => (
          <span key={i} className={p.accent ? "scrub-word is-accent" : undefined}>
            {p.text}{" "}
          </span>
        ))}
      </p>
    );
  }

  return (
    <p ref={ref} className={`word-scrub ${className ?? ""}`.trim()} aria-label={label}>
      {words.map(({ w, accent }, i) => {
        const start = i / words.length;
        // Each word fades over ~2.5 words' worth of scroll, so a soft
        // front travels through the sentence instead of hard switches.
        const end = Math.min(1, start + 2.5 / words.length);
        return (
          <span key={i} aria-hidden="true">
            <Word progress={scrollYProgress} range={[start, end]} accent={accent}>
              {w}
            </Word>{" "}
          </span>
        );
      })}
    </p>
  );
}
