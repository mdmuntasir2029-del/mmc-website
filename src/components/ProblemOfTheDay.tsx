import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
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

/** One category's problem card — owns its own hint/guess/solution state
 *  so each category in the same day's set works independently. */
function ProblemCard({ problem }: { problem: Problem }) {
  const [hintsShown, setHintsShown] = useState(0);
  const [guess, setGuess] = useState("");
  const [status, setStatus] = useState<"idle" | "correct" | "incorrect">("idle");
  const [solutionShown, setSolutionShown] = useState(false);

  const problemHtml = useMemo(() => renderLatex(problem.latexProblem), [problem]);
  const solutionHtml = useMemo(() => renderLatex(problem.solutionText), [problem]);

  function handleCheck(e: FormEvent) {
    e.preventDefault();
    if (!guess.trim()) return;
    const correct = guess.trim().toLowerCase() === problem.answerText.trim().toLowerCase();
    setStatus(correct ? "correct" : "incorrect");
    if (correct) setSolutionShown(true);
  }

  function revealNextHint() {
    const next = Math.min(hintsShown + 1, problem.hints.length);
    setHintsShown(next);
    if (next >= problem.hints.length) setSolutionShown(true);
  }

  return (
    <Reveal className="potd-panel">
      {problem.category && <span className="potd-category-label">{problem.category}</span>}
      {(problem.round || problem.region || problem.year) && (
        <span className="potd-source-label">
          {[problem.round, problem.region, problem.year].filter(Boolean).join(" · ")}
        </span>
      )}
      <div className="potd-statement" dangerouslySetInnerHTML={problemHtml} />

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
          <div dangerouslySetInnerHTML={solutionHtml} />
        </div>
      )}
    </Reveal>
  );
}

/**
 * Home page: every Problem of the Day dated the most recent day, one
 * per category, each KaTeX-rendered with its own hints revealed one at
 * a time and its own answer check. Renders nothing until at least one
 * problem exists, so the section simply isn't there while the admin
 * hasn't posted one.
 */
export default function ProblemOfTheDay() {
  const [problems, setProblems] = useState<Problem[]>([]);

  useEffect(() => {
    db.getLatestProblemsOfTheDay()
      .then(setProblems)
      .catch(() => {});
  }, []);

  if (problems.length === 0) return null;

  return (
    <section className="section potd" id="problem-of-the-day">
      <div className="container">
        <div className="potd-head">
          <div>
            <span className="eyebrow">
              <span className="brand-rule" aria-hidden="true" />
              {formatDate(problems[0].problemDate)}
            </span>
            <SplitHeading parts={[{ text: "Problems of the" }, { text: "day", accent: true }]} />
          </div>
        </div>

        {problems.map((problem) => (
          <ProblemCard key={problem.id} problem={problem} />
        ))}
      </div>
    </section>
  );
}
