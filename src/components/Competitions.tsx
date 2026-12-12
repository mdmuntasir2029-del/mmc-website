import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as db from "../lib/db";
import type {
  Leaderboard,
  CompetitionArchiveEntry,
  UpcomingCompetition,
} from "../lib/types";
import { useSiteSections } from "../hooks/useSiteSections";
import SplitHeading from "./motion/SplitHeading";
import Reveal from "./motion/Reveal";

function startOfDay(isoDate: string): number {
  return new Date(isoDate + "T00:00:00").getTime();
}

function useCountdown(targetISODate: string | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!targetISODate) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [targetISODate]);

  if (!targetISODate) return null;
  const diff = Math.max(0, startOfDay(targetISODate) - now);
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff % 86400000) / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
  };
}

function formatDate(isoDate: string): string {
  const d = new Date(isoDate + "T00:00:00");
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/**
 * Home page: the next contest's countdown, the top of the first
 * leaderboard, and the past-paper archive (signed-URL downloads from
 * the private mmc-files bucket). Each block only appears when it has
 * data, and the whole section renders nothing while all three are
 * empty.
 */
export default function Competitions() {
  const { sections } = useSiteSections();
  const [leaderboard, setLeaderboard] = useState<Leaderboard | null>(null);
  const [archive, setArchive] = useState<CompetitionArchiveEntry[]>([]);
  const [upcoming, setUpcoming] = useState<UpcomingCompetition[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [today] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  });

  useEffect(() => {
    Promise.all([
      db.getLeaderboards(),
      db.getCompetitionArchive(),
      db.getUpcomingCompetitions(),
    ])
      .then(([boards, arch, up]) => {
        setLeaderboard(boards.find((b) => b.entries.length > 0) ?? null);
        setArchive(arch);
        setUpcoming(up);
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  // The list is sorted by date; skip contests that have already happened.
  const nextEvent = upcoming.find((c) => startOfDay(c.eventDate) >= today) ?? null;
  const countdown = useCountdown(nextEvent?.eventDate ?? null);

  async function handleDownload(path: string, id: string) {
    setDownloadingId(id);
    try {
      const url = await db.getFileUrl(path);
      window.open(url, "_blank", "noopener");
    } finally {
      setDownloadingId(null);
    }
  }

  if (!loaded || (!leaderboard && archive.length === 0 && !nextEvent)) return null;

  return (
    <section className="section competitions" id="competitions">
      <div className="container">
        <div className="competitions-head">
          <span className="eyebrow">
            <span className="brand-rule" aria-hidden="true" />
            Competitions
          </span>
          <SplitHeading parts={[{ text: "Contests, rankings and" }, { text: "past papers", accent: true }]} />
        </div>

        <Reveal className="competitions-grid">
          {nextEvent && countdown && (
            <div className="card comp-card comp-countdown">
              <span className="comp-label">Next contest</span>
              <h3>{nextEvent.name}</h3>
              <time className="comp-date" dateTime={nextEvent.eventDate}>
                {formatDate(nextEvent.eventDate)}
              </time>
              <div
                className="comp-countdown-row"
                role="timer"
                aria-label={`${countdown.days} days, ${countdown.hours} hours to go`}
              >
                {(
                  [
                    [countdown.days, "days"],
                    [countdown.hours, "hours"],
                    [countdown.minutes, "minutes"],
                    [countdown.seconds, "seconds"],
                  ] as const
                ).map(([value, unit]) => (
                  <div className="comp-countdown-cell" key={unit} aria-hidden="true">
                    <span className="comp-countdown-num">{String(value).padStart(2, "0")}</span>
                    <span className="comp-countdown-unit">{unit}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {leaderboard && (
            <div className="card comp-card comp-rankings">
              <span className="comp-label">Rankings</span>
              <h3>{leaderboard.game}</h3>
              <ol className="comp-rankings-list">
                {leaderboard.entries.slice(0, 6).map((e, i) => (
                  <li key={e.id}>
                    <span className="comp-rank">{i + 1}</span>
                    <span className="comp-rank-name">{e.playerName}</span>
                    <span className="comp-rank-score">{e.score ?? "—"}</span>
                  </li>
                ))}
              </ol>
              {sections.leaderboard && (
                <Link to="/leaderboard" className="text-link comp-more">
                  Full leaderboard &rarr;
                </Link>
              )}
            </div>
          )}

          {archive.length > 0 && (
            <div className="card comp-card comp-archive">
              <span className="comp-label">Contest archive</span>
              <ul className="comp-archive-list">
                {archive.map((a) => (
                  <li className="comp-archive-item" key={a.id}>
                    <div>
                      <div className="comp-archive-name">{a.contestName}</div>
                      <div className="comp-archive-year">{a.contestYear}</div>
                    </div>
                    <div className="comp-archive-actions">
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        disabled={downloadingId === a.id}
                        onClick={() => handleDownload(a.paperPath, a.id)}
                      >
                        Paper
                      </button>
                      {a.solutionPath && (
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          disabled={downloadingId === a.id}
                          onClick={() => handleDownload(a.solutionPath!, a.id)}
                        >
                          Solutions
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}
