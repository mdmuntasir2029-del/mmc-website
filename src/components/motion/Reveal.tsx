import { motion, useReducedMotion } from "framer-motion";
import type { CSSProperties, ReactNode } from "react";
import { DUR, EASE_OUT_LUXE } from "./motionTokens";

/**
 * One entrance for one container (its children are carried, never
 * staggered a second time). Use for the support beat of a moment: the
 * paragraph and actions under a SplitHeading, a photo frame, a row of
 * facts. `trigger="load"` for heroes, `"view"` (once) further down.
 */
export default function Reveal({
  children,
  className,
  style,
  delay = 0,
  y = 14,
  trigger = "view",
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  delay?: number;
  /** Travel in px. Support travels less than the lead; decoration passes 0. */
  y?: number;
  trigger?: "load" | "view";
  as?: "div" | "p" | "section" | "ul";
}) {
  const reduce = useReducedMotion();
  const Comp = motion[as];
  const play =
    trigger === "load"
      ? { animate: { opacity: 1, y: 0 } }
      : { whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "0px 0px -10% 0px" } };

  return (
    <Comp
      className={className}
      style={style}
      initial={{ opacity: 0, y: reduce ? 0 : y }}
      {...play}
      transition={{
        duration: reduce ? 0.3 : y === 0 ? DUR.decoration : DUR.support,
        ease: EASE_OUT_LUXE,
        delay: reduce ? 0 : delay,
      }}
    >
      {children}
    </Comp>
  );
}
