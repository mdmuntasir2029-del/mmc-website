import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSiteSections } from "../hooks/useSiteSections";

/**
 * First-visit site tour.
 *
 * A first-time visitor gets a small, non-blocking offer ("New here?")
 * a moment after the page loads. Accepting walks them through the main
 * navigation one item at a time, with a spotlight on each link; on a
 * phone, where the links sit behind the menu button, the steps show as
 * centred cards instead. Answering the offer either way is remembered
 * in localStorage, and anyone can replay the tour from the footer
 * (which dispatches START_TOUR_EVENT).
 */

export const START_TOUR_EVENT = "mmc:start-tour";
const SEEN_KEY = "mmc_tour_seen";
const OFFER_DELAY_MS = 1500;

// Routes where a pop-up would get in the way (admin, exams, sign-in).
const NO_OFFER = [/^\/admin/, /^\/mock-olympiad\/.+/, /^\/signin/, /^\/reset-password/];

interface Step {
  title: string;
  body: string;
  /** CSS selector of the element to spotlight; omitted = centred card. */
  target?: string;
}

const navLink = (href: string) => `.navbar-links a[href="${href}"]`;

function hasSeenTour() {
  try {
    return localStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return true; // storage blocked: don't nag on every page load
  }
}

function markTourSeen() {
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // Private browsing: the offer may simply show again next visit.
  }
}

/** The element, if it is actually on screen (not inside a closed menu). */
function visibleTarget(selector?: string): HTMLElement | null {
  if (!selector) return null;
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return null;
  // The phone menu collapses to max-height: 0 with overflow hidden, so
  // its links keep their size; check they aren't clipped by an ancestor.
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    const cs = getComputedStyle(p);
    if (cs.visibility === "hidden" || cs.opacity === "0") return null;
    if (cs.overflow !== "visible") {
      const pr = p.getBoundingClientRect();
      const midX = r.left + r.width / 2;
      const midY = r.top + r.height / 2;
      if (midX < pr.left || midX > pr.right || midY < pr.top || midY > pr.bottom) return null;
    }
  }
  return el;
}

export default function SiteTour() {
  const { pathname } = useLocation();
  const { isAdmin } = useAuth();
  const { sections } = useSiteSections();

  const [offerOpen, setOfferOpen] = useState(false);
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const buildSteps = useCallback((): Step[] => {
    const list: Step[] = [
      {
        title: "Welcome to Manarat Mathletes Club",
        body: "Here's a one-minute look around the site. Use the buttons or your arrow keys, and press Esc to leave at any time.",
      },
    ];
    // On a phone the links are folded into the menu button: point at it
    // once, then describe each page in a centred card.
    if (visibleTarget(".navbar-toggle")) {
      list.push({
        title: "The menu",
        body: "Every page on the site is in this menu. Here's what you'll find in it.",
        target: ".navbar-toggle",
      });
    }
    list.push({
      title: "Home",
      body: "The logo always brings you back here: photos and videos from the latest session, announcements, the problem of the day and upcoming competitions.",
      target: ".navbar-brand",
    });
    if (sections.about)
      list.push({
        title: "About",
        body: "Who we are, the current team and what we've been up to.",
        target: navLink("/about"),
      });
    if (sections.awards)
      list.push({
        title: "Awards",
        body: "Medals and results our members have won.",
        target: navLink("/awards"),
      });
    if (sections.articles || sections.resources)
      list.push({
        title: "Club Publications",
        body: "Articles by members, plus presentations, quizzes and question banks you can download.",
        target: navLink("/club-publications"),
      });
    if (sections.announcements)
      list.push({
        title: "Announcements",
        body: "Club news. You can like a post and leave a comment.",
        target: navLink("/announcements"),
      });
    if (sections.fests)
      list.push({
        title: "Events",
        body: "Fests and competitions. Register online and you'll get a ticket with a QR code.",
        target: navLink("/fests"),
      });
    if (sections.mock_olympiad)
      list.push({
        title: "Mock Olympiad",
        body: "Practise with a real olympiad-style paper under exam conditions.",
        target: navLink("/mock-olympiad"),
      });
    if (sections.leaderboard)
      list.push({
        title: "Leaderboard",
        body: "Scores from the games we play in sessions.",
        target: navLink("/leaderboard"),
      });
    if (sections.hall_of_fame)
      list.push({
        title: "Hall of Fame",
        body: "The members who've made their mark on the club.",
        target: navLink("/hall-of-fame"),
      });
    list.push({
      title: "That's the tour",
      body: "Want to see it again? Use \u201cTake the tour\u201d at the bottom of any page. See you on Thursday!",
    });
    return list;
  }, [sections]);

  const startTour = useCallback(() => {
    markTourSeen();
    setOfferOpen(false);
    returnFocusRef.current = document.activeElement as HTMLElement | null;
    setSteps(buildSteps());
    setStepIndex(0);
  }, [buildSteps]);

  const endTour = useCallback(() => {
    setSteps(null);
    setRect(null);
    returnFocusRef.current?.focus?.();
  }, []);

  // Offer the tour once, to first-time visitors only.
  useEffect(() => {
    if (isAdmin || steps || hasSeenTour()) return;
    if (NO_OFFER.some((re) => re.test(pathname))) return;
    const id = setTimeout(() => setOfferOpen(true), OFFER_DELAY_MS);
    return () => clearTimeout(id);
  }, [pathname, isAdmin, steps]);

  // Replay from anywhere (the footer link).
  useEffect(() => {
    window.addEventListener(START_TOUR_EVENT, startTour);
    return () => window.removeEventListener(START_TOUR_EVENT, startTour);
  }, [startTour]);

  const step = steps?.[stepIndex];

  // Track where the current step's target is, through scroll and resize.
  useLayoutEffect(() => {
    if (!step) return;
    const update = () => setRect(visibleTarget(step.target)?.getBoundingClientRect() ?? null);
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update);
    };
  }, [step]);

  // Move focus to the card on every step, so screen readers announce it.
  useEffect(() => {
    if (step) cardRef.current?.focus();
  }, [step]);

  useEffect(() => {
    if (!steps) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") endTour();
      else if (e.key === "ArrowRight")
        setStepIndex((i) => (i < steps.length - 1 ? i + 1 : i));
      else if (e.key === "ArrowLeft") setStepIndex((i) => Math.max(0, i - 1));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [steps, endTour]);

  // Hidden (not dismissed) on pages where it doesn't belong.
  const offerVisible = offerOpen && !NO_OFFER.some((re) => re.test(pathname));

  if (offerVisible && !steps) {
    return (
      <div className="tour-offer" role="dialog" aria-labelledby="tour-offer-title">
        <p id="tour-offer-title" className="tour-offer-title">
          New here?
        </p>
        <p className="tour-offer-body">Take a one-minute tour of the site.</p>
        <div className="tour-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={startTour}>
            Show me around
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              markTourSeen();
              setOfferOpen(false);
            }}
          >
            No thanks
          </button>
        </div>
      </div>
    );
  }

  if (!steps || !step) return null;

  const isLast = stepIndex === steps.length - 1;
  const PAD = 6;
  const cardWidth = Math.min(360, window.innerWidth - 24);
  const cardStyle = rect
    ? {
        width: cardWidth,
        top: rect.bottom + PAD + 12,
        left: Math.min(
          Math.max(12, rect.left + rect.width / 2 - cardWidth / 2),
          window.innerWidth - cardWidth - 12
        ),
      }
    : { width: cardWidth };

  return (
    <div className="tour-layer">
      {/* Catches stray clicks so the page underneath stays put. */}
      <div className={rect ? "tour-blocker" : "tour-blocker tour-blocker--dim"} onClick={endTour} />
      {rect && (
        <div
          className="tour-spotlight"
          aria-hidden="true"
          style={{
            top: rect.top - PAD,
            left: rect.left - PAD,
            width: rect.width + PAD * 2,
            height: rect.height + PAD * 2,
          }}
        />
      )}
      <div
        ref={cardRef}
        className={rect ? "tour-card" : "tour-card tour-card--center"}
        style={cardStyle}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-step-title"
        aria-describedby="tour-step-body"
        tabIndex={-1}
      >
        <p className="tour-progress">
          {stepIndex + 1} of {steps.length}
        </p>
        <h2 id="tour-step-title" className="tour-title">
          {step.title}
        </h2>
        <p id="tour-step-body" className="tour-body">
          {step.body}
        </p>
        <div className="tour-actions">
          {stepIndex > 0 && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setStepIndex((i) => i - 1)}
            >
              Back
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={isLast ? endTour : () => setStepIndex((i) => i + 1)}
          >
            {isLast ? "Done" : "Next"}
          </button>
          {!isLast && (
            <button type="button" className="tour-skip" onClick={endTour}>
              Skip tour
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
