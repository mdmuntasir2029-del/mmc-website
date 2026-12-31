import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import * as db from "../../lib/db";
import type { ProblemOfTheDay } from "../../lib/types";
import FormattingTextarea from "../../components/FormattingTextarea";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function AdminProblemOfTheDay() {
  const [problems, setProblems] = useState<ProblemOfTheDay[]>([]);
  const [loading, setLoading] = useState(true);

  const [problemDate, setProblemDate] = useState(todayISO());
  const [category, setCategory] = useState("");
  const [round, setRound] = useState("");
  const [region, setRegion] = useState("");
  const [year, setYear] = useState("");
  const [latexProblem, setLatexProblem] = useState("");
  const [hintsText, setHintsText] = useState("");
  const [answerText, setAnswerText] = useState("");
  const [solutionText, setSolutionText] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setLoading(true);
    setProblems(await db.getProblemsOfTheDay());
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!category.trim() || !latexProblem.trim() || !answerText.trim() || !solutionText.trim()) {
      setError("A category, a problem, an answer, and a solution are all required.");
      return;
    }
    setSubmitting(true);
    try {
      await db.addProblemOfTheDay({
        problemDate,
        category: category.trim(),
        round: round.trim(),
        region: region.trim(),
        year: year.trim() ? parseInt(year, 10) : null,
        latexProblem: latexProblem.trim(),
        hints: hintsText
          .split("\n")
          .map((h) => h.trim())
          .filter(Boolean),
        answerText: answerText.trim(),
        solutionText: solutionText.trim(),
      });
      setCategory("");
      setRound("");
      setRegion("");
      setYear("");
      setLatexProblem("");
      setHintsText("");
      setAnswerText("");
      setSolutionText("");
      load();
    } catch {
      setError("Could not save this problem (is this date+category combination already used?).");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    await db.deleteProblemOfTheDay(id);
    load();
  }

  return (
    <>
      <div className="admin-content-header">
        <div>
          <h2>Problems of the Day</h2>
          <p>
            Every entry dated the most recent day is shown together on the
            home page, one per category — add one entry per category
            (e.g. Primary, Junior) for the same date to cover all of them.
            Wrap math in single dollar signs
            (e.g. "Prove that $\sqrt{2}$ is irrational.") — everything
            outside $...$ renders as plain text, everything inside
            renders with KaTeX.
          </p>
        </div>
      </div>

      <div className="panel">
        <div className="panel-title-row">
          <h3 style={{ margin: 0 }}>Add a problem</h3>
        </div>
        {error && <div className="form-msg error">{error}</div>}
        <form onSubmit={handleAdd}>
          <div className="form-row">
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>
                Date <span className="required">*</span>
              </label>
              <input
                type="date"
                value={problemDate}
                onChange={(e) => setProblemDate(e.target.value)}
              />
            </div>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>
                Category <span className="required">*</span>
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Primary, Junior, Higher Secondary"
              />
            </div>
          </div>
          <div className="form-field">
            <label>Source (optional — for a problem taken from a real past olympiad)</label>
            <p style={{ fontSize: "0.85rem", color: "var(--ink-soft)", marginTop: -4, marginBottom: 10 }}>
              e.g. Round "Regional", Region "Khulna", Year "2017".
            </p>
            <div className="form-row">
              <div className="form-field" style={{ marginBottom: 0 }}>
                <label>Round</label>
                <input
                  type="text"
                  value={round}
                  onChange={(e) => setRound(e.target.value)}
                  placeholder="e.g. Regional, Divisional, National"
                />
              </div>
              <div className="form-field" style={{ marginBottom: 0 }}>
                <label>Region</label>
                <input
                  type="text"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  placeholder="e.g. Khulna"
                />
              </div>
            </div>
            <div className="form-field" style={{ maxWidth: 160 }}>
              <label>Year</label>
              <input
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="e.g. 2017"
              />
            </div>
          </div>
          <div className="form-field">
            <label>
              Problem <span className="required">*</span>
            </label>
            <FormattingTextarea
              value={latexProblem}
              onChange={(e) => setLatexProblem(e.target.value)}
              placeholder="e.g. Prove that $\sqrt{2}$ is irrational."
              rows={3}
            />
          </div>
          <div className="form-field">
            <label>Hints (one per line, revealed one at a time)</label>
            <FormattingTextarea
              inline
              value={hintsText}
              onChange={(e) => setHintsText(e.target.value)}
              placeholder={"Assume the opposite is true.\nWrite $\\sqrt{2} = a/b$ in lowest terms."}
              rows={3}
            />
          </div>
          <div className="form-field">
            <label>
              Answer (plain text, checked against the visitor's input)
              <span className="required"> *</span>
            </label>
            <input
              type="text"
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              placeholder="e.g. irrational"
            />
          </div>
          <div className="form-field">
            <label>
              Step-by-step solution <span className="required">*</span>
            </label>
            <FormattingTextarea
              value={solutionText}
              onChange={(e) => setSolutionText(e.target.value)}
              placeholder="Revealed once the visitor answers correctly (or runs out of hints). Wrap math in $...$ here too."
              rows={4}
            />
          </div>
          <button
            className="btn btn-primary"
            type="submit"
            disabled={submitting}
            style={{ marginTop: 14 }}
          >
            {submitting ? "Adding..." : "Add problem"}
          </button>
        </form>
      </div>

      <div className="panel">
        {loading ? (
          <p>Loading...</p>
        ) : problems.length === 0 ? (
          <div className="empty-state">No problems added yet.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th style={{ width: 110 }}>Date</th>
                <th style={{ width: 120 }}>Category</th>
                <th style={{ width: 180 }}>Source</th>
                <th>Problem</th>
                <th style={{ width: 90 }} />
              </tr>
            </thead>
            <tbody>
              {problems.map((p) => (
                <tr key={p.id}>
                  <td>{p.problemDate}</td>
                  <td>{p.category || "—"}</td>
                  <td>{[p.round, p.region, p.year].filter(Boolean).join(" · ") || "—"}</td>
                  <td>{p.latexProblem}</td>
                  <td>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(p.id)}
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
