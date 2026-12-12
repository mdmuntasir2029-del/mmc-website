import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";

/**
 * A hairline of the accent green under the navbar that fills with the
 * page's reading progress. Decoration: it only scales on X (compositor
 * only), and it's hidden under reduced motion rather than left static.
 */
export default function ScrollProgress() {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 160, damping: 32, mass: 0.4 });
  if (reduce) return null;
  return <motion.span className="scroll-progress" style={{ scaleX }} aria-hidden="true" />;
}
