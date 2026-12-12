import { motion, useMotionTemplate, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { useRef } from "react";
import type { ReactNode } from "react";

/**
 * Scroll moment: a photo frame that opens from an inset window to its
 * full width as it travels up the screen, while the picture inside
 * settles from a slight zoom. Two parts of one object, so they share one
 * progress value (together, not sequenced). Only the frame's clip and
 * the inner layer's scale change; the text around it never moves with
 * the scroll.
 *
 * Under reduced motion the frame is simply open.
 */
export default function ScrollUnveil({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    // From the frame's top entering the screen to its centre reaching
    // the middle: the unveil is finished by the time you can see it all.
    offset: ["start end", "center center"],
  });
  // A light spring takes the edge off wheel steps so the clip glides.
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.6 });

  const insetX = useTransform(p, [0, 1], [11, 0]);
  const insetY = useTransform(p, [0, 1], [9, 0]);
  const radius = useTransform(p, [0, 1], [36, 20]);
  const clipPath = useMotionTemplate`inset(${insetY}% ${insetX}% round ${radius}px)`;
  const scale = useTransform(p, [0, 1], [1.16, 1]);

  if (reduce) {
    return (
      <div ref={ref} className={`unveil ${className ?? ""}`.trim()}>
        <div className="unveil-inner">{children}</div>
      </div>
    );
  }

  return (
    <motion.div ref={ref} className={`unveil ${className ?? ""}`.trim()} style={{ clipPath }}>
      <motion.div className="unveil-inner" style={{ scale }}>
        {children}
      </motion.div>
    </motion.div>
  );
}
