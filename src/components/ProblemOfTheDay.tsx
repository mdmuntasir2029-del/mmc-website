import { useEffect, useMemo, useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import * as db from "../lib/db";
import type { ProblemOfTheDay as Problem } from "../lib/types";
import SplitHeading from "./motion/SplitHeading";
import Reveal from "./motion/Reveal";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Renders mixed prose + inline math (admin writes math wrapped in
 * $...$, e.g. "Prove that $\sqrt{2}$ is irrational.") — passing the
 * whole string straight to katex.renderToString would treat every
 * character as math mode, which collapses ordinary word spacing since
 * math typesetting doesn't preserve literal whitespace the way text
 * does. Splitting on $...$ and only handing the math segments to KaTeX
 * keeps the surrounding prose as plain, normally-spaced text.
 */
function renderLatex(text: string): { __html: string } {
  const parts = text.split(/\$([^$]+)\$/g);
  const html = parts
    .map((part, i) => {
      // Odd indices are the captured $...$ groups.
      if (i % 2 === 1) {
        try {
          return katex.renderToString(part, { throwOnError: false, displayMode: false });
        } catch {
          return escapeHtml(part);
        }
      }
      return escapeHtml(part);
    })
    .join("");
  return { __html: html };
}

function formatDate(isoDate: string): string {
  const d = new Date(isoDate + "T00:00:00");
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/**
 * Home page: the newest Problem of the Day, KaTeX-rendered, with hints
 * revealed one at a time and an answer check that shows the stored
 * solution once solved (or once every hint is spent). Renders nothing
 * until a problem exists, so the section simply isn't there while the
 * admin hasn't posted one.
 */
export default function ProblemOfTheDay() {
  const [problem, setProblem] = useState<Problem | null>(null);

  const [hintsShown, setHintsShown] = useState(0);
  const [guess, setGuess] = useState("");
  const [status, setStatus] = useState<"idle" | "correct" | "incorrect">("idle");
  const [solutionShown, setSolutionShown] = useState(false);

  useEffect(() => {
    db.getLatestProblemOfTheDay()
      .then(setProblem)
      .catch(() => {});
  }, []);

  const problemHtml = useMemo(
    () => (problem ? renderLatex(problem.latexProblem) : null),
    [problem]
  );
  const solutionHtml = useMemo(
    () => (problem ? renderLatex(problem.solutionText) : null),
    [problem]
  );

  if (!problem) return null;

  function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    if (!problem || !guess.trim()) return;
    const correct =
      guess.trim().toLowerCase() === problem.answerText.trim().toLowerCase();
    setStatus(correct ? "correct" : "incorrect");
    if (correct) setSolutionShown(true);
  }

  function revealNextHint() {
    if (!problem) return;
    const next = Math.min(hintsShown + 1, problem.hints.length);
    setHintsShown(next);
    if (next >= problem.hints.length) setSolutionShown(true);
  }

  return (
    <section className="section potd" id="problem-of-the-day">
      <div className="container">
        <div className="potd-head">
          <div>
            <span className="eyebrow">
              <span className="brand-rule" aria-hidden="true" />
              {formatDate(problem.problemDate)}
            </span>
            <SplitHeading parts={[{ text: "Problem of the" }, { text: "day", accent: true }]} />
          </div>
        </div>

        <Reveal className="potd-panel">
          <div className="potd-statement" dangerouslySetInnerHTML={problemHtml ?? undefined} />

          {problem.hints.length > 0 && (
            <div className="potd-hints">
              {problem.hints.slice(0, hintsShown).map((hint, i) => (
                <p className="potd-hint" key={i}>
                  <span className="potd-hint-mark">Hint {i + 1}</span>
                  <span dangerouslySetInnerHTML={renderLatex(hint)} />
                </p>
              ))}
              {hintsShown < problem.hints.length && (
                <button type="button" className="text-link potd-hint-btn" onClick={revealNextHint}>
                  {hintsShown === 0 ? "Show a hint" : "Show the next hint"} ({hintsShown}/{problem.hints.length})
                </button>
              )}
            </div>
          )}

          <form className="potd-check" onSubmit={handleCheck}>
            <input
              aria-label="Your answer"
              type="text"
              value={guess}
              onChange={(e) => {
                setGuess(e.target.value);
                if (status !== "idle") setStatus("idle");
              }}
              placeholder="Your answer"
              autoComplete="off"
              className="potd-input"
            />
            <button type="submit" className="brand-btn brand-btn--solid" disabled={!guess.trim()}>
              Check
            </button>
          </form>

          <p className="potd-status" role="status" data-state={status}>
            {status === "correct" && "Correct. The full solution is below."}
            {status === "incorrect" && "Not quite. Try a hint, or keep going."}
          </p>

          {solutionShown && (
            <div className="potd-solution">
              <span className="potd-solution-label">Solution</span>
              <div dangerouslySetInnerHTML={solutionHtml ?? undefined} />
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}
