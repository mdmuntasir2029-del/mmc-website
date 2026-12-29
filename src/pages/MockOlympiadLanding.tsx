import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as db from "../lib/db";
import type { MockOlympiad } from "../lib/types";
import { olympiadPhase } from "../lib/mockOlympiadStatus";
import SectionUnavailable from "../components/SectionUnavailable";
import { useSiteSections } from "../hooks/useSiteSections";

function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

function phaseBadge(olympiad: MockOlympiad, now: number): { label: string; className: string } {
  const phase = olympiadPhase(olympiad);
  if (phase === "closed") return { label: "Closed", className: "event-pill--closed" };
  if (phase === "open") return { label: "Open now", className: "event-pill--open" };
  const diff = Math.max(0, new Date(olympiad.startsAt).getTime() - now);
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  return { label: `Starts in ${hours}h ${minutes}m`, className: "event-pill--not-yet-open" };
}

export default function MockOlympiadLanding() {
  const { sections, loaded } = useSiteSections();
  const [olympiads, setOlympiads] = useState<MockOlympiad[]>([]);
  const [dataLoaded, setDataLoaded] = useState(false);
  const now = useNow();

  useEffect(() => {
    db.getMockOlympiads()
      .then((all) => setOlympiads(all.filter((o) => o.status === "published")))
      .catch(() => {})
      .finally(() => setDataLoaded(true));
  }, []);

  if (loaded && !sections.mock_olympiad) {
    return <SectionUnavailable />;
  }

  return (
    <div className="mock-olympiad-landing">
      <section className="section">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">Manarat Mathletes Club</span>
            <h1>Mock Olympiad</h1>
            <p>Pick your category below. The question paper and answer sheet unlock automatically at the scheduled start time.</p>
          </div>

          {!dataLoaded ? (
            <p className="empty-state">Loading...</p>
          ) : olympiads.length === 0 ? (
            <p className="empty-state">No mock olympiad is scheduled right now.</p>
          ) : (
            <div className="fest-card-grid">
              {olympiads.map((o) => {
                const badge = phaseBadge(o, now);
                return (
                  <Link to={`/mock-olympiad/${o.slug}`} className="fest-card" key={o.id}>
                    <div className="fest-card-body">
                      <span className={`event-pill ${badge.className}`}>{badge.label}</span>
                      <h3>{o.name}</h3>
                      <div className="fest-card-meta">
                        <span>{o.numQuestions} questions</span>
                        <span>{new Date(o.startsAt).toLocaleString()}</span>
                        <span>{o.durationMinutes} min</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
