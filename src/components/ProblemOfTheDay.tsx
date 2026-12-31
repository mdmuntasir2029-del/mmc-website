import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import * as db from "../lib/db";
import type { ProblemOfTheDay as Problem } from "../lib/types";
import SplitHeading from "./motion/SplitHeading";
import Reveal from "./motion/Reveal";
import FormattedText from "./FormattedText";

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
      <FormattedText className="potd-statement" text={problem.latexProblem} />

      {problem.hints.length > 0 && (
        <div className="potd-hints">
          {problem.hints.slice(0, hintsShown).map((hint, i) => (
            <p className="potd-hint" key={i}>
              <span className="potd-hint-mark">Hint {i + 1}</span>
              <FormattedText text={hint} inline />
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
          <FormattedText text={problem.solutionText} />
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
