import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useSiteSections } from "../hooks/useSiteSections";

/**
 * First-visit site tour.
 *
 * A first-time visitor gets a small, non-blocking offer ("New here?")
 * a moment after the page loads. Accepting takes them to the home page
 * and walks through the main navigation one item at a time, with a
 * spotlight on each link (on a phone, where the links sit behind the
 * menu button, those steps show as centred cards), then scrolls down
 * the home page through its own sections: session photos and videos,
 * the programme, Problems of the Day, competitions, announcements,
 * articles and the report-an-issue button.
 *
 * Home-page steps are optional: a section that is switched off, or has
 * nothing to show yet (it renders nothing), is skipped when the tour
 * reaches it. Answering the offer either way is remembered in
 * localStorage, and anyone can replay the tour from the footer (which
 * dispatches START_TOUR_EVENT).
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
  /** Scroll the target into view first (it sits in the page, not the fixed navbar). */
  scroll?: boolean;
  /** Skip the step when its target isn't on the page (section off or empty). */
  optional?: boolean;
}

const navLink = (href: string) => `.navbar-links a[href="${href}"]`;

/** A menu step, shown only if that link is actually in the menu. */
const navStep = (title: string, body: string, href: string): Step => ({
  title,
  body,
  target: navLink(href),
  optional: true,
});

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

function isAvailable(step: Step) {
  return !step.optional || (!!step.target && !!document.querySelector(step.target));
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

function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

export default function SiteTour() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const { sections } = useSiteSections();

  const [offerOpen, setOfferOpen] = useState(false);
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardHeight, setCardHeight] = useState(240);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const buildSteps = useCallback((): Step[] => {
    const list: Step[] = [
      {
        title: "Welcome to Manarat Mathletes Club",
        body: "Here's a quick look around: first the pages in the menu, then what's on the home page. Use the buttons or your arrow keys, and press Esc to leave at any time.",
      },
    ];

    // ---- The menu ----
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
      body: "The logo always brings you back to the home page. We'll look around it in a moment.",
      target: ".navbar-brand",
    });
    if (sections.about)
      list.push(navStep("About", "Who we are, the current team and what we've been up to.", "/about"));
    if (sections.awards)
      list.push(navStep("Awards", "Medals and results our members have won.", "/awards"));
    if (sections.articles || sections.resources)
      list.push(navStep("Club Publications", "Articles by members, plus presentations, quizzes and question banks you can download.", "/club-publications"));
    if (sections.announcements)
      list.push(navStep("Announcements", "Every piece of club news in one place. You can like a post and leave a comment.", "/announcements"));
    if (sections.fests)
      list.push(navStep("Events", "Fests and competitions. Register online and you'll get a ticket with a QR code.", "/fests"));
    if (sections.mock_olympiad)
      list.push(navStep("Mock Olympiad", "Practise with a real olympiad-style paper under exam conditions.", "/mock-olympiad"));
    if (sections.leaderboard)
      list.push(navStep("Leaderboard", "Scores from the games we play in sessions.", "/leaderboard"));
    if (sections.hall_of_fame)
      list.push(navStep("Hall of Fame", "The members who've made their mark on the club.", "/hall-of-fame"));

    // ---- The home page (each skipped if that section isn't showing) ----
    const home = (title: string, body: string, target: string): Step => ({
      title,
      body,
      target,
      scroll: true,
      optional: true,
    });
    list.push(
      home(
        "From the latest session",
        "Photos and videos from our most recent Thursday session. Use the arrows to flip through them.",
        ".brand-photo .hero-slideshow-frame"
      ),
      home(
        "How we meet and compete",
        "What a year in the club looks like: weekly sessions, contest prep, shared resources and a community of mathletes.",
        "#lineup .lineup-head"
      ),
      home(
        "Problems of the day",
        "New problems to try, right here on the home page. Type your answer and check it on the spot.",
        "#problem-of-the-day .potd-head"
      ),
      home(
        "Competitions",
        "A countdown to the next contest, the latest rankings and past papers you can download, with solutions where we have them.",
        "#competitions .competitions-head"
      ),
      home(
        "Latest announcements",
        "The newest club news. Open one to read it in full, or tap \u201cView all\u201d for the rest.",
        "#announcements .section-heading"
      ),
      home(
        "Articles",
        "Write-ups by club members. Worth a read when you have a few minutes.",
        ".brand-close-link"
      ),
      {
        title: "Something not working?",
        body: "This button is on every page. Use it to tell us about anything broken on the site.",
        target: ".report-issue-fab",
        optional: true,
      },
      {
        title: "That's the tour",
        body: "Want to see it again? Use \u201cTake the tour\u201d at the bottom of any page. See you on Thursday!",
      }
    );
    return list;
  }, [sections]);

  const startTour = useCallback(() => {
    markTourSeen();
    setOfferOpen(false);
    returnFocusRef.current = document.activeElement as HTMLElement | null;
    // The second half of the tour is the home page, so it always runs there.
    if (window.location.pathname !== "/") navigate("/");
    window.scrollTo({ top: 0 });
    setSteps(buildSteps());
    setStepIndex(0);
  }, [buildSteps, navigate]);

  const endTour = useCallback(() => {
    setSteps(null);
    setRect(null);
    returnFocusRef.current?.focus?.();
  }, []);

  /** Move to the next (+1) or previous (-1) step whose target is on the page. */
  const go = useCallback(
    (dir: 1 | -1) => {
      if (!steps) return;
      setStepIndex((i) => {
        for (let j = i + dir; j >= 0 && j < steps.length; j += dir) {
          if (isAvailable(steps[j])) return j;
        }
        return i;
      });
    },
    [steps]
  );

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

  // Bring an in-page target into view, then track where it is through
  // scrolling, resizing and the section's own entrance animation.
  useLayoutEffect(() => {
    if (!step) return;
    const update = () => setRect(visibleTarget(step.target)?.getBoundingClientRect() ?? null);
    if (step.scroll && step.target) {
      document.querySelector(step.target)?.scrollIntoView({
        block: "center",
        behavior: prefersReducedMotion() ? "auto" : "smooth",
      });
    }
    update();
    const timers = [350, 800, 1400].map((ms) => setTimeout(update, ms));
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update);
    };
  }, [step]);

  // Track the card's height so it can sit above a target near the
  // bottom of the screen instead of running off it.
  useLayoutEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setCardHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, [steps]);

  // Move focus to the card on every step, so screen readers announce it.
  useEffect(() => {
    if (step) cardRef.current?.focus({ preventScroll: true });
  }, [step]);

  useEffect(() => {
    if (!steps) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") endTour();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [steps, endTour, go]);

  // Hidden (not dismissed) on pages where it doesn't belong.
  const offerVisible = offerOpen && !NO_OFFER.some((re) => re.test(pathname));

  if (offerVisible && !steps) {
    return (
      <div className="tour-offer" role="dialog" aria-labelledby="tour-offer-title">
        <p id="tour-offer-title" className="tour-offer-title">
          New here?
        </p>
        <p className="tour-offer-body">Take a quick tour of the site.</p>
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

  // Count only the steps that will actually be shown (sections that are
  // off or empty drop out), so "3 of 12" stays honest.
  const shown = steps.filter((s, i) => i === stepIndex || isAvailable(s));
  const position = shown.indexOf(step) + 1;
  const isLast = stepIndex === steps.length - 1;

  const PAD = 6;
  const GAP = 12;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const cardWidth = Math.min(360, vw - 24);
  let cardStyle: CSSProperties = { width: cardWidth };
  if (rect) {
    const h = cardHeight;
    const below = rect.bottom + PAD + GAP;
    const above = rect.top - PAD - GAP - h;
    const top = below + h <= vh - 12 ? below : above >= 12 ? above : vh - h - 12;
    cardStyle = {
      width: cardWidth,
      top,
      left: Math.min(Math.max(12, rect.left + rect.width / 2 - cardWidth / 2), vw - cardWidth - 12),
    };
  }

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
        {/* Not on the welcome card: the home page may still be loading,
            and the count would jump as its sections appear. */}
        {stepIndex > 0 && (
          <p className="tour-progress">
            {position} of {shown.length}
          </p>
        )}
        <h2 id="tour-step-title" className="tour-title">
          {step.title}
        </h2>
        <p id="tour-step-body" className="tour-body">
          {step.body}
        </p>
        <div className="tour-actions">
          {stepIndex > 0 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => go(-1)}>
              Back
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={isLast ? endTour : () => go(1)}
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
