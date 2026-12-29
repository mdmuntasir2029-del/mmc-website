import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import * as db from "../lib/db";
import type { MockOlympiad, MockOlympiadSubmission, CustomFieldValues } from "../lib/types";
import { olympiadPhase } from "../lib/mockOlympiadStatus";
import SectionUnavailable from "../components/SectionUnavailable";
import { useSiteSections } from "../hooks/useSiteSections";

function describeError(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "object" && err !== null && "message" in err && typeof err.message === "string" && err.message) {
    return err.message;
  }
  return "Something went wrong. Please try again.";
}

function useTick(intervalMs = 1000) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
}

function useCountdown(targetMs: number) {
  useTick();
  const diff = Math.max(0, targetMs - Date.now());
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return { hours, minutes, seconds };
}

export default function MockOlympiadExam() {
  const { slug, accessCode: accessCodeParam } = useParams<{ slug: string; accessCode?: string }>();
  const navigate = useNavigate();
  const { sections, loaded } = useSiteSections();

  const [olympiad, setOlympiad] = useState<MockOlympiad | null>(null);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [submission, setSubmission] = useState<MockOlympiadSubmission | null>(null);
  const [resumeError, setResumeError] = useState("");
  const [resumeCodeInput, setResumeCodeInput] = useState("");

  const [agreedToInstructions, setAgreedToInstructions] = useState(false);
  const [particulars, setParticulars] = useState<CustomFieldValues>({});
  const [particularsError, setParticularsError] = useState("");
  const [savingParticulars, setSavingParticulars] = useState(false);
  const [particularsSavedAt, setParticularsSavedAt] = useState<string | null>(null);

  const [answerInputs, setAnswerInputs] = useState<Record<string, string>>({});
  const [answerState, setAnswerState] = useState<Record<string, { saving: boolean; savedAt: string | null }>>({});

  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState("");
  const [copied, setCopied] = useState(false);

  useTick(1000);

  useEffect(() => {
    if (!slug) return;
    db.getMockOlympiadBySlug(slug)
      .then(setOlympiad)
      .catch(() => setOlympiad(null))
      .finally(() => setDataLoaded(true));
  }, [slug]);

  const phase = olympiad ? olympiadPhase(olympiad) : "not_started";
  const closesAtMs = olympiad ? new Date(olympiad.startsAt).getTime() + olympiad.durationMinutes * 60_000 : 0;
  // Called unconditionally (before any early return below) so hook order
  // never changes between renders — it just targets "now" harmlessly
  // while `olympiad` is still loading.
  const countdown = useCountdown(
    olympiad ? (phase === "not_started" ? new Date(olympiad.startsAt).getTime() : closesAtMs) : Date.now()
  );

  // Load an existing submission whenever the URL names one.
  useEffect(() => {
    if (!olympiad || !accessCodeParam) return;
    setResumeError("");
    db.getMyMockOlympiadSubmission(olympiad.id, accessCodeParam)
      .then((sub) => {
        if (!sub) {
          setResumeError("We couldn't find a submission for that access code on this category.");
          return;
        }
        setSubmission(sub);
        setParticulars(sub.particulars);
        setAnswerInputs(sub.answers);
      })
      .catch((err) => setResumeError(describeError(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [olympiad, accessCodeParam]);

  // Fetch (and refresh) the signed PDF URL while open and loaded — and
  // drop it the instant the phase isn't "open" any more, so the paper
  // can't keep being shown client-side past the close.
  useEffect(() => {
    if (!olympiad || !submission || phase !== "open" || !olympiad.pdfPath) {
      setPdfUrl(null);
      return;
    }
    let cancelled = false;
    db.getMockOlympiadPdfUrl(olympiad.pdfPath, olympiad.startsAt, olympiad.durationMinutes)
      .then((url) => {
        if (!cancelled) setPdfUrl(url);
      })
      .catch((err) => {
        if (!cancelled) setPdfError(describeError(err));
      });
    return () => {
      cancelled = true;
    };
  }, [olympiad, submission, phase]);

  function handleResume(e: FormEvent) {
    e.preventDefault();
    const code = resumeCodeInput.trim();
    if (!code || !slug) return;
    navigate(`/mock-olympiad/${slug}/${code}`);
  }

  async function handleStartOrSaveParticulars(e: FormEvent) {
    e.preventDefault();
    setParticularsError("");
    if (!olympiad) return;
    if (!submission && olympiad.instructions.trim() && !agreedToInstructions) {
      setParticularsError('Please confirm you have read and understood the instructions above.');
      return;
    }
    for (const field of olympiad.fields) {
      if (field.required && !(particulars[field.key] ?? "").trim()) {
        setParticularsError(`"${field.label}" is required.`);
        return;
      }
    }
    setSavingParticulars(true);
    try {
      const result = await db.saveMockOlympiadParticulars(
        olympiad.id,
        submission?.accessCode ?? null,
        particulars
      );
      setParticularsSavedAt(result.updatedAt);
      if (!submission) {
        setSubmission({ id: result.id, accessCode: result.accessCode, particulars, answers: {}, updatedAt: result.updatedAt });
        navigate(`/mock-olympiad/${slug}/${result.accessCode}`, { replace: true });
      }
    } catch (err) {
      setParticularsError(describeError(err));
    } finally {
      setSavingParticulars(false);
    }
  }

  async function handleSaveAnswer(questionNumber: number) {
    if (!olympiad || !submission) return;
    const key = String(questionNumber);
    setAnswerState((s) => ({ ...s, [key]: { saving: true, savedAt: s[key]?.savedAt ?? null } }));
    try {
      const updatedAt = await db.saveMockOlympiadAnswer(
        olympiad.id,
        submission.accessCode,
        questionNumber,
        answerInputs[key] ?? ""
      );
      setAnswerState((s) => ({ ...s, [key]: { saving: false, savedAt: updatedAt } }));
    } catch (err) {
      setAnswerState((s) => ({ ...s, [key]: { saving: false, savedAt: s[key]?.savedAt ?? null } }));
      setParticularsError(describeError(err));
    }
  }

  async function copyCode() {
    if (!submission) return;
    try {
      await navigator.clipboard.writeText(submission.accessCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable — the code is still shown on screen.
    }
  }

  if (loaded && !sections.mock_olympiad) {
    return <SectionUnavailable />;
  }

  if (!dataLoaded) {
    return (
      <div className="container" style={{ padding: "100px 24px", textAlign: "center" }}>
        <p className="empty-state">Loading...</p>
      </div>
    );
  }

  if (!olympiad) {
    return (
      <div className="container" style={{ padding: "100px 24px", textAlign: "center" }}>
        <p className="empty-state">Category not found.</p>
        <Link to="/mock-olympiad" className="text-link">&larr; Back to Mock Olympiad</Link>
      </div>
    );
  }

  return (
    <div className="mock-olympiad-exam">
      <section className="section">
        <div className="container">
          <p className="fest-breadcrumb">
            <Link to="/mock-olympiad">Mock Olympiad</Link> &rarr; {olympiad.name}
          </p>

          <div className="section-heading" style={{ textAlign: "left" }}>
            <h1>{olympiad.name}</h1>
            <p>{olympiad.numQuestions} questions &middot; {olympiad.durationMinutes} minutes once started</p>
          </div>

          {phase === "not_started" && (
            <div className="olympiad-lock-panel">
              <p className="empty-state">
                This category isn't open yet. It unlocks automatically at{" "}
                {new Date(olympiad.startsAt).toLocaleString()}.
              </p>
              <div className="event-countdown">
                Starts in {countdown.hours}h {countdown.minutes}m {countdown.seconds}s
              </div>
            </div>
          )}

          {phase === "closed" && !submission && (
            <div className="olympiad-lock-panel">
              <p className="empty-state">The submission window for this category has closed.</p>
              <form onSubmit={handleResume} className="olympiad-resume-form">
                <input
                  type="text"
                  placeholder="Access code, e.g. OLY-7K2Q9F"
                  value={resumeCodeInput}
                  onChange={(e) => setResumeCodeInput(e.target.value)}
                />
                <button className="btn btn-secondary" type="submit">View my answers</button>
              </form>
              {resumeError && <div className="form-msg error">{resumeError}</div>}
            </div>
          )}

          {phase === "open" && !submission && olympiad.instructions.trim() && (
            <div className="olympiad-instructions-panel">
              <h3 style={{ marginTop: 0 }}>Instructions</h3>
              <p style={{ whiteSpace: "pre-wrap" }}>{olympiad.instructions}</p>
              <label className="olympiad-instructions-ack">
                <input
                  type="checkbox"
                  checked={agreedToInstructions}
                  onChange={(e) => setAgreedToInstructions(e.target.checked)}
                />
                I have read and understood this.
              </label>
            </div>
          )}

          {phase === "open" && !submission && (
            <div className="mock-olympiad-grid">
              <div className="olympiad-resume-box">
                <p>Already started on another device?</p>
                <form onSubmit={handleResume} className="olympiad-resume-form">
                  <input
                    type="text"
                    placeholder="Access code, e.g. OLY-7K2Q9F"
                    value={resumeCodeInput}
                    onChange={(e) => setResumeCodeInput(e.target.value)}
                  />
                  <button className="btn btn-secondary" type="submit">Resume</button>
                </form>
                {resumeError && <div className="form-msg error">{resumeError}</div>}
              </div>

              <div className="event-register-panel">
                <h3 style={{ marginTop: 0 }}>Your particulars</h3>
                <form onSubmit={handleStartOrSaveParticulars}>
                  {particularsError && <div className="form-msg error">{particularsError}</div>}
                  {olympiad.fields.map((field) => (
                    <div className="form-field" key={field.key}>
                      <label>
                        {field.label} {field.required && <span className="required">*</span>}
                      </label>
                      {field.type === "textarea" ? (
                        <textarea
                          value={particulars[field.key] ?? ""}
                          onChange={(e) => setParticulars({ ...particulars, [field.key]: e.target.value })}
                          rows={3}
                        />
                      ) : field.type === "select" ? (
                        <select
                          value={particulars[field.key] ?? ""}
                          onChange={(e) => setParticulars({ ...particulars, [field.key]: e.target.value })}
                        >
                          <option value="">Select...</option>
                          {(field.options ?? []).map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={particulars[field.key] ?? ""}
                          onChange={(e) => setParticulars({ ...particulars, [field.key]: e.target.value })}
                        />
                      )}
                    </div>
                  ))}
                  <button
                    className="btn btn-primary"
                    type="submit"
                    disabled={savingParticulars || (!!olympiad.instructions.trim() && !agreedToInstructions)}
                    style={{ width: "100%" }}
                  >
                    {savingParticulars ? "Starting..." : "Start"}
                  </button>
                  {!!olympiad.instructions.trim() && !agreedToInstructions && (
                    <p style={{ fontSize: "0.85rem", color: "var(--ink-soft)", marginTop: 6 }}>
                      Confirm you've read the instructions above to continue.
                    </p>
                  )}
                </form>
              </div>
            </div>
          )}

          {submission && (phase === "open" || phase === "closed") && (
            <>
              <div className="olympiad-access-code">
                Your access code: <strong>{submission.accessCode}</strong>{" "}
                <button type="button" className="btn btn-secondary btn-sm" onClick={copyCode}>
                  {copied ? "Copied!" : "Copy"}
                </button>
                <p>Save this to resume on another device before the window closes.</p>
              </div>

              <div className="mock-olympiad-grid">
                <div className="mock-olympiad-pdf-wrap">
                  {phase === "closed" ? (
                    <p className="empty-state">The question paper is no longer available — the window has closed.</p>
                  ) : !olympiad.pdfPath ? (
                    <p className="empty-state">No question paper has been uploaded for this category yet.</p>
                  ) : pdfError ? (
                    <div className="form-msg error">{pdfError}</div>
                  ) : pdfUrl ? (
                    <iframe
                      className="mock-olympiad-pdf"
                      // view=FitH fits the page to the iframe's width
                      // instead of a fixed 100% zoom. toolbar=0/navpanes=0
                      // hide the browser's own PDF toolbar entirely —
                      // during a timed exam that toolbar's built-in
                      // "Summarize" button and annotation/text tools are
                      // an integrity risk, not a feature worth keeping.
                      src={`${pdfUrl}#toolbar=0&navpanes=0&view=FitH`}
                      title={`${olympiad.name} question paper`}
                    />
                  ) : (
                    <p className="empty-state">Loading the question paper...</p>
                  )}
                </div>

                <div className="event-register-panel">
                  <h3 style={{ marginTop: 0 }}>Your particulars</h3>
                  <form onSubmit={handleStartOrSaveParticulars}>
                    {particularsError && <div className="form-msg error">{particularsError}</div>}
                    {olympiad.fields.map((field) => (
                      <div className="form-field" key={field.key}>
                        <label>
                          {field.label} {field.required && <span className="required">*</span>}
                        </label>
                        {phase === "closed" ? (
                          <p>{particulars[field.key] || "—"}</p>
                        ) : field.type === "textarea" ? (
                          <textarea
                            value={particulars[field.key] ?? ""}
                            onChange={(e) => setParticulars({ ...particulars, [field.key]: e.target.value })}
                            rows={3}
                          />
                        ) : field.type === "select" ? (
                          <select
                            value={particulars[field.key] ?? ""}
                            onChange={(e) => setParticulars({ ...particulars, [field.key]: e.target.value })}
                          >
                            <option value="">Select...</option>
                            {(field.options ?? []).map((opt) => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={particulars[field.key] ?? ""}
                            onChange={(e) => setParticulars({ ...particulars, [field.key]: e.target.value })}
                          />
                        )}
                      </div>
                    ))}
                    {phase === "open" && (
                      <button className="btn btn-secondary" type="submit" disabled={savingParticulars} style={{ width: "100%" }}>
                        {savingParticulars ? "Saving..." : "Save particulars"}
                        {particularsSavedAt && !savingParticulars ? ` — saved ${new Date(particularsSavedAt).toLocaleTimeString()}` : ""}
                      </button>
                    )}
                  </form>

                  <h3>Answers</h3>
                  {Array.from({ length: olympiad.numQuestions }, (_, i) => i + 1).map((qNum) => {
                    const key = String(qNum);
                    const state = answerState[key];
                    return (
                      <div className="mock-olympiad-answer-row" key={qNum}>
                        <label>Answer to question {qNum}</label>
                        {phase === "closed" ? (
                          <p>{answerInputs[key] || <em>blank</em>}</p>
                        ) : (
                          <div style={{ display: "flex", gap: 8 }}>
                            <input
                              type="text"
                              value={answerInputs[key] ?? ""}
                              onChange={(e) => setAnswerInputs({ ...answerInputs, [key]: e.target.value })}
                            />
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              disabled={state?.saving}
                              onClick={() => handleSaveAnswer(qNum)}
                            >
                              {state?.saving ? "Saving..." : "Save"}
                            </button>
                          </div>
                        )}
                        {state?.savedAt && !state.saving && (
                          <span className="mock-olympiad-answer-saved">Saved at {new Date(state.savedAt).toLocaleTimeString()}</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
