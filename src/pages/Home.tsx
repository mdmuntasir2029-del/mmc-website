import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import HeroSlideshow from "../components/HeroSlideshow";
import AnnouncementsPanel from "../components/AnnouncementsPanel";
import SineWave from "../components/SineWave";
import SplitHeading from "../components/motion/SplitHeading";
import Reveal from "../components/motion/Reveal";
import WordScrub from "../components/motion/WordScrub";
import ScrollUnveil from "../components/motion/ScrollUnveil";
import ProblemOfTheDay from "../components/ProblemOfTheDay";
import Competitions from "../components/Competitions";
import { useScrollScrub, usePinnedScrollEnabled } from "../hooks/useScrollScrub";
import { useSiteSections } from "../hooks/useSiteSections";
import { IconTrophy, IconBook, IconUsers } from "../components/icons";

const HIGHLIGHTS = [
  {
    icon: <span aria-hidden="true">&Sigma;</span>,
    title: "Weekly Sessions",
    desc: "Weekly Sessions every Thursday. Chime in, whether you like math or like fun or both. ",
  },
  {
    icon: <IconTrophy size={26} />,
    title: "Prepare and Participate",
    desc: "Prepare for team and individual contests and olympiads. Participate in inter-school meets and other competitive math events.",
  },
  {
    icon: <IconBook size={26} />,
    title: "Contribute and Contest",
    desc: "Presentations, quizzes, and question banks shared by the club and members alike, all in one place.",
  },
  {
    icon: <IconUsers size={26} />,
    title: "A Community of Mathletes",
    desc: "Work with peers who love numbers just as much as you do.",
  },
];

// Vertical offset of each lineup card, taken from the same 1.5-period
// sine curve SineWave draws (sampled at the card's horizontal centre),
// so the cards sit along the wave. Kept a little inside its amplitude so
// they don't crowd the heading / CTA.
const waveRestY = (i: number, count: number) =>
  Math.round(-60 * Math.sin(((i + 0.5) / count) * Math.PI * 3));

// Fraction of the pinned scrub each card waits for before it reveals —
// spaced so a card pops in roughly as the drawn wavefront reaches it.
const revealAt = (i: number, count: number) => (i + 0.35) / count;

export default function Home() {
  const pinned = usePinnedScrollEnabled();
  const { sections } = useSiteSections();
  const lineupScrub = useScrollScrub(pinned);

  // When the pinned scrub is off (mobile / reduced motion) the lineup
  // cards are simply shown — no scroll-reveal gate, so they can't get
  // stuck invisible if an observer never fires.
  const lineupProgress = pinned ? lineupScrub.progress : 1;

  return (
    <div className={pinned ? "home-page home-page--pinned" : "home-page"}>
      {/* Hero entrance, one wave (lead: the headline words; support: the
          lede, then the actions; decoration: the facts row fades in
          place). Nothing here moves with the scroll. */}
      <section className="hero brand-hero">
        <div className="container brand-hero-inner">
          <SplitHeading
            as="h1"
            trigger="load"
            delay={0.05}
            className="brand-hero-title"
            parts={[{ text: "Mathematics", accent: true }, { text: "like you have never seen before." }]}
          />

          <Reveal trigger="load" as="p" delay={0.34} y={12} className="brand-hero-lede">
            A student-run math club with weekly sessions every Thursday,
            olympiad preparation and a shared library of problems, open to
            Classes 3 to A2.
          </Reveal>

          <Reveal trigger="load" delay={0.42} y={8} className="brand-hero-actions">
            {sections.fests ? (
              <Link to="/fests" className="brand-btn brand-btn--solid">
                Browse events
              </Link>
            ) : sections.announcements ? (
              <a href="#announcements" className="brand-btn brand-btn--solid">
                See upcoming events
              </a>
            ) : null}
            {sections.about && (
              <Link to="/about" className="brand-btn brand-btn--line">
                About the club
              </Link>
            )}
          </Reveal>

          <Reveal trigger="load" as="ul" delay={0.56} y={0} className="brand-facts">
            <li>
              <span className="brand-fact-value">Thursdays</span>
              <span className="brand-fact-label">Weekly sessions</span>
            </li>
            <li>
              <span className="brand-fact-value">Classes 3&ndash;A2</span>
              <span className="brand-fact-label">Open to</span>
            </li>
            <li>
              <span className="brand-fact-value">30+</span>
              <span className="brand-fact-label">Active members</span>
            </li>
            <li>
              <span className="brand-fact-value">2026&ndash;27</span>
              <span className="brand-fact-label">Current session</span>
            </li>
          </Reveal>
        </div>
      </section>

      {/* Scroll moment 1: the session photos unveil from an inset frame. */}
      {sections.session_photos && <HeroSlideshow unveil />}

      {/* Scroll moment 2: the club's statement lights up as it's read. */}
      <section className="section brand-statement">
        <div className="container">
          <span className="eyebrow">
            <span className="brand-rule" aria-hidden="true" />
            The club
          </span>
          <WordScrub
            className="brand-statement-text"
            parts={[
              { text: "Every Thursday, students from Class 3 to A2 pull up chairs around" },
              { text: "the same hard problem.", accent: true },
              { text: "We argue over proofs, train for olympiads and leave a little sharper than we came." },
            ]}
          />
        </div>
      </section>

      {sections.lineup && (
        <div className="pin-outer lineup-outer" ref={lineupScrub.outerRef}>
          <div className="pin-sticky">
            <section className="section section-lineup" id="lineup">
              <div className="container">
                <div className="lineup-head">
                  <div>
                    <span className="eyebrow">
                      <span className="brand-rule" aria-hidden="true" />
                      This year&rsquo;s program
                    </span>
                    <SplitHeading parts={[{ text: "How we meet &" }, { text: "compete", accent: true }]} />
                  </div>
                  {sections.resources && (
                    <Link to="/club-publications/resources" className="text-link">
                      Browse resources &rarr;
                    </Link>
                  )}
                </div>

                <div className="lineup-stage">
                  <SineWave progress={lineupProgress} vertical={!pinned} />
                  <div className="card-grid">
                    {HIGHLIGHTS.map((h, i) => {
                      const shown =
                        lineupProgress >= revealAt(i, HIGHLIGHTS.length);
                      return (
                        <div
                          className={`card lineup-card${shown ? " is-in" : ""}`}
                          key={h.title}
                          style={
                            {
                              "--rest-y": `${waveRestY(i, HIGHLIGHTS.length)}px`,
                              transitionDelay: pinned ? "0ms" : `${i * 120}ms`,
                            } as CSSProperties
                          }
                        >
                          <div className="lineup-card-top">
                            <span className="card-icon">{h.icon}</span>
                            <span className="card-index" aria-hidden="true">
                              {String(i + 1).padStart(2, "0")}
                            </span>
                          </div>
                          <h3>{h.title}</h3>
                          <p>{h.desc}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Scroll moment 3: a session video unveils the same way the photos
          did, further down the page so the two moments don't repeat
          back-to-back. */}
      <section className="section brand-video">
        <div className="container">
          <span className="eyebrow">
            <span className="brand-rule" aria-hidden="true" />
            Inside a session
          </span>
          <ScrollUnveil>
            <div className="club-video-frame">
              <video
                src="/videos/club-session.mp4"
                poster="/videos/club-session-poster.jpg"
                controls
                playsInline
                preload="metadata"
                aria-label="A Manarat Mathletes Club session in progress"
              />
            </div>
          </ScrollUnveil>
        </div>
      </section>

      {sections.problem_of_the_day && <ProblemOfTheDay />}

      {sections.competitions && <Competitions />}

      {sections.announcements && <AnnouncementsPanel />}

      {sections.articles && (
        <section className="section brand-close">
          <div className="container">
            <span className="eyebrow">
              <span className="brand-rule" aria-hidden="true" />
              Club publications
            </span>
            <Link to="/club-publications/articles" className="brand-close-link">
              <SplitHeading
                parts={[{ text: "Read the articles our" }, { text: "members", accent: true }, { text: "write." }]}
              />
              <span className="brand-close-cta">
                <span className="brand-close-cta-label">Browse articles</span>
                {/* Two arrows: on hover the first leaves right as the second
                    arrives from the left, so the arrow reads as moving on. */}
                <span className="brand-close-cta-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></svg>
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></svg>
                </span>
              </span>
            </Link>
          </div>
        </section>
      )}
    </div>
  );
}
