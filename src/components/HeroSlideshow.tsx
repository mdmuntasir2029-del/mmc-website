import { useEffect, useRef, useState } from "react";
import * as db from "../lib/db";
import ScrollUnveil from "./motion/ScrollUnveil";
import type { SessionPhoto } from "../lib/types";

const AUTO_ADVANCE_MS = 5000;

function prefersReducedMotion() {
  return typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * A compact, user-controllable carousel of the latest session's photos
 * and videos (the same data the admin's Session Photos page manages),
 * shown below the hero text rather than behind it — auto-advances, but
 * can also be stepped through with the prev/next arrows or the dots,
 * same pattern as the About page's ActivitySlideshow.
 *
 * A video slide plays muted while it is the active slide and the
 * carousel moves on when it ends, instead of after the usual 5 seconds.
 */
export default function HeroSlideshow({ unveil = false }: { unveil?: boolean }) {
  const [photos, setPhotos] = useState<SessionPhoto[]>([]);
  const [index, setIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const videoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());
  const [reducedMotion] = useState(prefersReducedMotion);

  useEffect(() => {
    db.getLatestSessionPhotos()
      .then((data) => setPhotos(data?.photos ?? []))
      .catch(() => {});
  }, []);

  const active = photos[index];
  const activeIsVideo = active?.mediaType === "video";

  // Photos advance on a timer; a video slide advances when it ends.
  useEffect(() => {
    if (photos.length < 2 || activeIsVideo) return;
    const id = setTimeout(() => {
      setIndex((i) => (i + 1) % photos.length);
    }, AUTO_ADVANCE_MS);
    return () => clearTimeout(id);
  }, [photos.length, index, activeIsVideo]);

  // Play only the active video (from the start), pause the rest.
  useEffect(() => {
    videoRefs.current.forEach((video, id) => {
      if (active && id === active.id) {
        video.currentTime = 0;
        if (!reducedMotion) video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }, [active, reducedMotion]);

  if (photos.length === 0) return null;

  const next = () => setIndex((i) => (i + 1) % photos.length);

  const frame = (
    <div className="hero-slideshow-frame">
      <div className="slideshow-viewport hero-slideshow-viewport">
        {photos.map((p, i) => (
          <figure
            key={p.id}
            className={`slideshow-slide${i === index ? " is-active" : ""}`}
          >
            {p.mediaType === "video" ? (
              <video
                ref={(el) => {
                  if (el) videoRefs.current.set(p.id, el);
                  else videoRefs.current.delete(p.id);
                }}
                src={p.imageUrl}
                muted={muted}
                playsInline
                // With reduced motion the video never starts on its own,
                // so give the visitor the native controls to play it.
                controls={reducedMotion}
                loop={photos.length === 1}
                preload={i === index ? "auto" : "metadata"}
                onEnded={photos.length > 1 ? next : undefined}
                aria-label={p.caption ?? "Club session video"}
              />
            ) : (
              <img
                src={p.imageUrl}
                srcSet={p.imageSrcSet || undefined}
                sizes={unveil ? "(max-width: 1240px) 100vw, 1240px" : "(max-width: 820px) 100vw, 820px"}
                width={1600}
                height={1200}
                alt={p.caption ?? "Club session photo"}
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : undefined}
                decoding="async"
              />
            )}
            {p.caption && (
              <figcaption>
                <span className="slideshow-caption">{p.caption}</span>
              </figcaption>
            )}
          </figure>
        ))}
      </div>

      {activeIsVideo && !reducedMotion && (
        <button
          type="button"
          className="slideshow-sound"
          aria-pressed={!muted}
          onClick={() => setMuted((m) => !m)}
        >
          {muted ? "Sound on" : "Sound off"}
        </button>
      )}

      {photos.length > 1 && (
        <>
          <button
            type="button"
            className="slideshow-nav slideshow-nav--prev"
            aria-label="Previous slide"
            onClick={() => setIndex((i) => (i - 1 + photos.length) % photos.length)}
          >
            &larr;
          </button>
          <button
            type="button"
            className="slideshow-nav slideshow-nav--next"
            aria-label="Next slide"
            onClick={next}
          >
            &rarr;
          </button>

          <div className="slideshow-dots">
            {photos.map((p, i) => (
              <button
                key={p.id}
                type="button"
                className={`slideshow-dot${i === index ? " is-active" : ""}`}
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => setIndex(i)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );

  if (!unveil) return frame;

  // Rebrand: the frame is its own section and opens with the scroll
  // (see ScrollUnveil). Rendered here, not in Home, so an empty photo
  // set leaves no empty section behind.
  return (
    <section className="brand-photo" aria-label="Club session photos and videos">
      <div className="container">
        <ScrollUnveil>{frame}</ScrollUnveil>
      </div>
    </section>
  );
}
