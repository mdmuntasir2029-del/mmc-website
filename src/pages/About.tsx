import { Link } from "react-router-dom";
import ActivitySlideshow from "../components/ActivitySlideshow";
import CurrentLineup from "../components/CurrentLineup";
import TestimonialsPanel from "../components/TestimonialsPanel";
import SectionUnavailable from "../components/SectionUnavailable";
import SplitHeading from "../components/motion/SplitHeading";
import Reveal from "../components/motion/Reveal";
import { usePinnedScrollEnabled } from "../hooks/useScrollScrub";
import { useSiteSections } from "../hooks/useSiteSections";

export default function About() {
  const pinned = usePinnedScrollEnabled();
  const { sections, loaded } = useSiteSections();

  if (loaded && !sections.about) {
    return <SectionUnavailable />;
  }

  return (
    <div className={pinned ? "about-page about-page--pinned" : "about-page"}>
      <section className="section section-about" id="about">
        <div className="container about-grid">
          <div className="about-text">
            <Reveal trigger="load" y={0} as="p" className="eyebrow">
              <span className="brand-rule" aria-hidden="true" />
              About the club
            </Reveal>
            <SplitHeading
              as="h1"
              trigger="load"
              parts={[{ text: "Where" }, { text: "mathletes", accent: true }, { text: "are made" }]}
            />
            <Reveal trigger="load" as="p" delay={0.3} y={12}>
              Manarat Mathletes Club (MMC) brings together students who see
              math as more than a subject &mdash; a way of thinking. We run
              weekly sessions, prepare members for competitions, and build a
              shared library of resources for everyone in the club.
            </Reveal>
            {sections.lineup && (
              <Link to="/#lineup" className="text-link">
                See how the club runs &rarr;
              </Link>
            )}
          </div>

          <Reveal trigger="load" delay={0.45} y={10} className="info-grid">
            <div className="info-cell">
              <div className="info-value">Thursdays</div>
              <div className="info-label">Weekly Sessions</div>
            </div>
            <div className="info-cell">
              <div className="info-value">Classes 3&ndash;A2</div>
              <div className="info-label">Open To</div>
            </div>
            <div className="info-cell">
              <div className="info-value">30+</div>
              <div className="info-label">Active Members</div>
            </div>
            <div className="info-cell">
              <div className="info-value">2026&ndash;27</div>
              <div className="info-label">Current Session</div>
            </div>
          </Reveal>
        </div>
      </section>

      {sections.activity_slideshow && <ActivitySlideshow />}
      {sections.current_lineup && <CurrentLineup />}
      {sections.testimonials && <TestimonialsPanel />}
    </div>
  );
}
