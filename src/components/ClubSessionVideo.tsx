import { useEffect, useRef, useState } from "react";

function prefersReducedMotion() {
  return typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Plays the clip once it's mostly in view and pauses it again once it
 * isn't, instead of waiting for a click — muted, since that's the only
 * way a browser allows autoplay without a user gesture; the native
 * controls still let a visitor unmute or pause it themselves.
 */
export default function ClubSessionVideo() {
  const ref = useRef<HTMLVideoElement | null>(null);
  const [reducedMotion] = useState(prefersReducedMotion);

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.play().catch(() => {});
        } else {
          el.pause();
        }
      },
      { threshold: 0.5 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  return (
    <video
      ref={ref}
      src="/videos/club-session.mp4"
      poster="/videos/club-session-poster.jpg"
      controls
      muted
      loop
      playsInline
      preload="metadata"
      aria-label="Intra-School Math Solve Off in progress"
    />
  );
}
