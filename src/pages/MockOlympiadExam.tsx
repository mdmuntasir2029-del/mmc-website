import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import * as db from "../lib/db";
import type { MockOlympiad, MockOlympiadSubmission, CustomFieldValues } from "../lib/types";
import { olympiadPhase, formatDhakaTime, formatDhakaClock } from "../lib/mockOlympiadStatus";
import { useServerNow } from "../hooks/useServerNow";
import SectionUnavailable from "../components/SectionUnavailable";
import { useSiteSections } from "../hooks/useSiteSections";
import FormattedText from "../components/FormattedText";

function describeError(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "object" && err !== null && "message" in err && typeof err.message === "string" && err.message) {
    return err.message;
  }
  return "Something went wrong. Please try again.";
}

function computeCountdown(now: number, targetMs: number) {
  const diff = Math.max(0, targetMs - now);
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return { hours, minutes, seconds, diffMs: diff };
}

const AUTOSAVE_DEBOUNCE_MS = 1500;
const RETRY_DELAYS_MS = [4000, 8000, 15000]; // then repeats at 15s
const CLOSING_SOON_MS = 5 * 60_000;

type AnswerStatus = "idle" | "dirty" | "saving" | "saved" | "error" | "invalid";

// Answers are whole numbers only (0, 1, 2, ...), or blank. The server
// enforces the same rule (save_mock_olympiad_answer in schema.sql); this
// keeps the box from taking anything but digits.
const COMPLETE_NUMBER = /^\d+$/;

function isSavableAnswer(value: string): boolean {
  const v = value.trim();
  return v === "" || COMPLETE_NUMBER.test(v);
}

/** Keeps only the digits. */
function keepNumberCharacters(value: string): string {
  return value.replace(/[^0-9]/g, "");
}

interface AnswerFieldState {
  status: AnswerStatus;
  savedAt: string | null;
  retryCount: number;
}

const EMPTY_ANSWER_STATE: AnswerFieldState = { status: "idle", savedAt: null, retryCount: 0 };

// A soft, same-browser nudge against accidentally starting a second
// submission — not real enforcement (a different browser, incognito
// window, or cleared storage bypasses it trivially). The actual
// enforcement is server-side: mock_olympiad_check_unique_field() in
// schema.sql rejects a second submission that reuses the same value for
// whichever particulars field the admin marked "Must be unique".
function startedStorageKey(olympiadId: string): string {
  return `mock_olympiad_started_${olympiadId}`;
}

function readStartedElsewhere(olympiadId: string): string | null {
  try {
    return localStorage.getItem(startedStorageKey(olympiadId));
  } catch {
    return null;
  }
}

function forgetStarted(olympiadId: string): void {
  try {
    localStorage.removeItem(startedStorageKey(olympiadId));
  } catch {
    // Storage unavailable: nothing was remembered either.
  }
}

/** A random id for this browser, kept in its storage. The server lets
 *  only the device holding an exam save to it (one device at a time). */
function getDeviceId(): string {
  try {
    let id = localStorage.getItem("mmc_device_id");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("mmc_device_id", id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

function errorHint(err: unknown): string {
  if (typeof err === "object" && err !== null && "hint" in err && typeof err.hint === "string") return err.hint;
  return "";
}

/** "held": this device has the exam. "busy": another device has it open.
 *  "moved": it was moved to another device while open here. */
type DeviceHold = "checking" | "held" | "busy" | "moved";
const DEVICE_CHECK_IN_MS = 15_000;

function rememberStarted(olympiadId: string, accessCode: string): void {
  try {
    localStorage.setItem(startedStorageKey(olympiadId), accessCode);
  } catch {
    // Storage unavailable (private browsing, quota, etc.) — the nudge
    // just won't show up next time; nothing else depends on it.
  }
}

export default function MockOlympiadExam() {
  const { slug, accessCode: accessCodeParam } = useParams<{ slug: string; accessCode?: string }>();
  const navigate = useNavigate();
  const { sections, loaded } = useSiteSections();
  // Server-synced "now" — a visitor's device clock can be wrong or
  // deliberately changed, and that must not change whether the exam
  // looks open or closed.
  const now = useServerNow();

  const [olympiad, setOlympiad] = useState<MockOlympiad | null>(null);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [submission, setSubmission] = useState<MockOlympiadSubmission | null>(null);
  const [resumeError, setResumeError] = useState("");
  const [resumeCodeInput, setResumeCodeInput] = useState("");
  const [startedElsewhereCode, setStartedElsewhereCode] = useState<string | null>(null);

  // One category per student: another category, running at the same
  // time, that this browser has started; a switch the student chose; and
  // a conflict the server found (started in another browser).
  const [otherStarted, setOtherStarted] = useState<{ id: string; name: string; slug: string; code: string } | null>(null);
  const [switchFrom, setSwitchFrom] = useState<{ id: string | null; name: string; code: string } | null>(null);
  const [conflict, setConflict] = useState<{ name: string; slug: string } | null>(null);
  const [switchCodeInput, setSwitchCodeInput] = useState("");

  // One device at a time.
  const [deviceId] = useState(getDeviceId);
  const [deviceHold, setDeviceHoldState] = useState<DeviceHold>("checking");
  const deviceHoldRef = useRef<DeviceHold>("checking");
  const [moving, setMoving] = useState(false);
  const [moveError, setMoveError] = useState("");

  const [agreedToInstructions, setAgreedToInstructions] = useState(false);
  const [particulars, setParticulars] = useState<CustomFieldValues>({});
  const [particularsError, setParticularsError] = useState("");
  const [savingParticulars, setSavingParticulars] = useState(false);
  const [particularsSavedAt, setParticularsSavedAt] = useState<string | null>(null);

  const [answerInputs, setAnswerInputs] = useState<Record<string, string>>({});
  const [answerState, setAnswerState] = useState<Record<string, AnswerFieldState>>({});

  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState("");
  const [copied, setCopied] = useState(false);

  // Always-fresh mirrors for use inside debounce/retry timers, which
  // close over whichever render scheduled them — reading these refs
  // instead of state avoids acting on a stale snapshot.
  const answerInputsRef = useRef<Record<string, string>>({});
  const submissionRef = useRef<MockOlympiadSubmission | null>(null);
  const olympiadRef = useRef<MockOlympiad | null>(null);
  const phaseRef = useRef<"not_started" | "open" | "closed">("not_started");
  const debounceTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const retryTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    if (!slug) return;
    db.getMockOlympiadBySlug(slug)
      .then(setOlympiad)
      .catch(() => setOlympiad(null))
      .finally(() => setDataLoaded(true));
  }, [slug]);

  useEffect(() => {
    if (!olympiad) return;
    setStartedElsewhereCode(readStartedElsewhere(olympiad.id));
  }, [olympiad]);

  // Has this browser started another category that runs at the same time?
  useEffect(() => {
    if (!olympiad) return;
    let cancelled = false;
    const start = new Date(olympiad.startsAt).getTime();
    const end = start + olympiad.durationMinutes * 60_000;
    db.getMockOlympiads()
      .then((all) => {
        if (cancelled) return;
        for (const o of all) {
          if (o.id === olympiad.id || o.status !== "published") continue;
          const s = new Date(o.startsAt).getTime();
          const e = s + o.durationMinutes * 60_000;
          const code = readStartedElsewhere(o.id);
          if (code && s < end && start < e) {
            setOtherStarted({ id: o.id, name: o.name, slug: o.slug, code });
            return;
          }
        }
        setOtherStarted(null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [olympiad]);

  const phase = olympiad ? olympiadPhase(olympiad, now) : "not_started";
  const closesAtMs = olympiad ? new Date(olympiad.startsAt).getTime() + olympiad.durationMinutes * 60_000 : 0;
  const countdown = computeCountdown(
    now,
    olympiad ? (phase === "not_started" ? new Date(olympiad.startsAt).getTime() : closesAtMs) : now
  );
  const msToClose = closesAtMs - now;
  const closingSoon = phase === "open" && msToClose > 0 && msToClose <= CLOSING_SOON_MS;

  useEffect(() => {
    olympiadRef.current = olympiad;
  }, [olympiad]);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  useEffect(() => {
    submissionRef.current = submission;
  }, [submission]);

  // Clear every pending timer on unmount (navigating away mid-exam
  // shouldn't leave a save or retry firing against an unmounted page).
  useEffect(() => {
    return () => {
      Object.values(debounceTimers.current).forEach(clearTimeout);
      Object.values(retryTimers.current).forEach(clearTimeout);
    };
  }, []);

  // Load an existing submission whenever the URL names one.
  useEffect(() => {
    if (!olympiad || !accessCodeParam) return;
    setResumeError("");
    setDeviceHold("checking");
    db.getMyMockOlympiadSubmission(olympiad.id, accessCodeParam)
      .then((sub) => {
        if (!sub) {
          setResumeError("We couldn't find a submission for that access code on this category.");
          return;
        }
        setSubmission(sub);
        setParticulars(sub.particulars);
        setAnswerInputs(sub.answers);
        answerInputsRef.current = sub.answers;
        rememberStarted(olympiad.id, accessCodeParam);
        setStartedElsewhereCode(accessCodeParam);
      })
      .catch((err) => setResumeError(describeError(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [olympiad, accessCodeParam]);

  // One device at a time: claim the exam when it opens on this page.
  useEffect(() => {
    if (!olympiad || !submission || phase !== "open" || deviceHold !== "checking") return;
    let cancelled = false;
    db.claimMockOlympiadDevice(olympiad.id, submission.accessCode, deviceId, false)
      .then((result) => {
        if (!cancelled) setDeviceHold(result === "busy" ? "busy" : "held");
      })
      .catch(() => {
        // Can't reach the server: carry on. Every save is still checked
        // there, so a device that doesn't hold the exam can't save.
        if (!cancelled) setDeviceHold("held");
      });
    return () => {
      cancelled = true;
    };
  }, [olympiad, submission, phase, deviceHold, deviceId]);

  // ...and check in every 15 seconds while holding it, to find out if it
  // has been moved to another device.
  useEffect(() => {
    if (!olympiad || !submission || phase !== "open" || deviceHold !== "held") return;
    const timer = setInterval(() => {
      db.claimMockOlympiadDevice(olympiad.id, submission.accessCode, deviceId, false)
        .then((result) => {
          if (result === "busy") markMoved();
        })
        .catch(() => {});
    }, DEVICE_CHECK_IN_MS);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [olympiad, submission, phase, deviceHold, deviceId]);

  // At the close, show what the server actually saved (another device
  // may have saved answers this one never saw).
  useEffect(() => {
    if (!olympiad || !submission || phase !== "closed") return;
    db.getMyMockOlympiadSubmission(olympiad.id, submission.accessCode)
      .then((sub) => {
        if (!sub) return;
        setParticulars(sub.particulars);
        setAnswerInputs(sub.answers);
        answerInputsRef.current = sub.answers;
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  function setDeviceHold(value: DeviceHold) {
    deviceHoldRef.current = value;
    setDeviceHoldState(value);
  }

  function markMoved() {
    Object.values(debounceTimers.current).forEach(clearTimeout);
    Object.values(retryTimers.current).forEach(clearTimeout);
    debounceTimers.current = {};
    retryTimers.current = {};
    setDeviceHold("moved");
  }

  async function handleMoveHere() {
    if (!olympiad || !submission) return;
    setMoving(true);
    setMoveError("");
    try {
      await db.claimMockOlympiadDevice(olympiad.id, submission.accessCode, deviceId, true);
      const sub = await db.getMyMockOlympiadSubmission(olympiad.id, submission.accessCode);
      if (sub) {
        setSubmission(sub);
        setParticulars(sub.particulars);
        setAnswerInputs(sub.answers);
        answerInputsRef.current = sub.answers;
        setAnswerState({});
      }
      setDeviceHold("held");
    } catch (err) {
      setMoveError(describeError(err));
    } finally {
      setMoving(false);
    }
  }

  function startSwitch(from: { id: string | null; name: string; code: string }) {
    if (
      !olympiad ||
      !confirm(
        `Switch to ${olympiad.name}? Your ${from.name} exam and all its answers will be deleted when you press Start. This can't be undone.`
      )
    ) {
      return false;
    }
    setSwitchFrom(from);
    return true;
  }

  // Fetch (and refresh) the signed PDF URL while open and loaded — and
  // drop it the instant the phase isn't "open" any more, so the paper
  // can't keep being shown client-side past the close.
  useEffect(() => {
    if (!olympiad || !submission || phase !== "open" || !olympiad.pdfPath || deviceHold !== "held") {
      setPdfUrl(null);
      return;
    }
    let cancelled = false;
    setPdfError("");
    db.getMockOlympiadPaperUrl(olympiad.id, submission.accessCode, deviceId)
      .then((url) => {
        if (!cancelled) setPdfUrl(url);
      })
      .catch((err) => {
        if (cancelled) return;
        if (errorHint(err) === "moved") markMoved();
        else setPdfError(describeError(err));
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [olympiad, submission, phase, deviceHold, deviceId]);

  function handleResume(e: FormEvent) {
    e.preventDefault();
    const code = resumeCodeInput.trim();
    if (!code || !slug) return;
    navigate(`/mock-olympiad/${slug}/${code}`);
  }

  function handleStartOrSaveParticulars(e: FormEvent) {
    e.preventDefault();
    void saveParticulars(switchFrom?.code ?? null);
  }

  async function handleSwitchWithCode() {
    if (!conflict) return;
    const code = switchCodeInput.trim();
    if (!code) {
      setParticularsError(`Enter the access code of your ${conflict.name} exam to switch.`);
      return;
    }
    if (!startSwitch({ id: null, name: conflict.name, code })) return;
    await saveParticulars(code);
  }

  async function saveParticulars(switchFromCode: string | null) {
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
        particulars,
        deviceId,
        submission ? null : switchFromCode
      );
      setParticularsSavedAt(result.updatedAt);
      if (!submission) {
        if (switchFrom?.id) forgetStarted(switchFrom.id);
        setSwitchFrom(null);
        setOtherStarted(null);
        setConflict(null);
        setDeviceHold("checking");
        setSubmission({ id: result.id, accessCode: result.accessCode, particulars, answers: {}, updatedAt: result.updatedAt });
        rememberStarted(olympiad.id, result.accessCode);
        navigate(`/mock-olympiad/${slug}/${result.accessCode}`, { replace: true });
      }
    } catch (err) {
      const hint = errorHint(err);
      if (hint === "moved") {
        markMoved();
      } else if (hint.startsWith("other_category:")) {
        const [, otherSlug, ...nameParts] = hint.split(":");
        setConflict({ slug: otherSlug, name: nameParts.join(":") });
        setSwitchFrom(null);
      }
      setParticularsError(describeError(err));
    } finally {
      setSavingParticulars(false);
    }
  }

  function clearRetry(key: string) {
    if (retryTimers.current[key]) {
      clearTimeout(retryTimers.current[key]);
      delete retryTimers.current[key];
    }
  }

  function scheduleRetry(questionNumber: number, key: string, attempt: number) {
    clearRetry(key);
    const delay = RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)];
    retryTimers.current[key] = setTimeout(() => {
      if (phaseRef.current === "open") handleSaveAnswer(questionNumber, attempt + 1);
    }, delay);
  }

  async function handleSaveAnswer(questionNumber: number, attempt = 0) {
    const oly = olympiadRef.current;
    const sub = submissionRef.current;
    if (!oly || !sub || deviceHoldRef.current === "moved" || deviceHoldRef.current === "busy") return;
    const key = String(questionNumber);
    if (debounceTimers.current[key]) {
      clearTimeout(debounceTimers.current[key]);
      delete debounceTimers.current[key];
    }
    clearRetry(key);
    if (!isSavableAnswer(answerInputsRef.current[key] ?? "")) {
      setAnswerState((s) => ({
        ...s,
        [key]: { ...(s[key] ?? EMPTY_ANSWER_STATE), status: "invalid" },
      }));
      return;
    }
    setAnswerState((s) => ({
      ...s,
      [key]: { ...(s[key] ?? EMPTY_ANSWER_STATE), status: "saving" },
    }));
    try {
      const updatedAt = await db.saveMockOlympiadAnswer(
        oly.id,
        sub.accessCode,
        questionNumber,
        answerInputsRef.current[key] ?? "",
        deviceId
      );
      setAnswerState((s) => ({ ...s, [key]: { status: "saved", savedAt: updatedAt, retryCount: 0 } }));
    } catch (err) {
      if (errorHint(err) === "moved") {
        setAnswerState((s) => ({ ...s, [key]: { ...(s[key] ?? EMPTY_ANSWER_STATE), status: "dirty" } }));
        markMoved();
        return;
      }
      setAnswerState((s) => ({
        ...s,
        [key]: { status: "error", savedAt: s[key]?.savedAt ?? null, retryCount: attempt + 1 },
      }));
      // Keep retrying in the background, as long as the window is still
      // open — losing a typed answer to a flaky connection is worse than
      // a few quiet background retries. The error message itself is
      // shown inline next to the box, not thrown up as a page error.
      void describeError(err);
      if (phaseRef.current === "open") scheduleRetry(questionNumber, key, attempt);
    }
  }

  function handleAnswerChange(questionNumber: number, rawValue: string) {
    const key = String(questionNumber);
    const value = keepNumberCharacters(rawValue);
    answerInputsRef.current = { ...answerInputsRef.current, [key]: value };
    setAnswerInputs(answerInputsRef.current);
    setAnswerState((s) => ({ ...s, [key]: { ...(s[key] ?? EMPTY_ANSWER_STATE), status: "dirty" } }));

    if (debounceTimers.current[key]) clearTimeout(debounceTimers.current[key]);
    debounceTimers.current[key] = setTimeout(() => {
      delete debounceTimers.current[key];
      handleSaveAnswer(questionNumber);
    }, AUTOSAVE_DEBOUNCE_MS);
  }

  function handleAnswerBlur(questionNumber: number) {
    const key = String(questionNumber);
    // A pending debounce timer is this box's own signal that it has an
    // edit not yet sent — flush it immediately instead of waiting out
    // the rest of the pause.
    if (debounceTimers.current[key]) {
      clearTimeout(debounceTimers.current[key]);
      delete debounceTimers.current[key];
      handleSaveAnswer(questionNumber);
    }
  }

  function handleRetryNow(questionNumber: number) {
    clearRetry(String(questionNumber));
    handleSaveAnswer(questionNumber);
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

  function openQuestionPaper() {
    if (!pdfUrl) return;
    window.open(`${pdfUrl}#toolbar=0&navpanes=0&view=FitH`, "_blank", "noopener,noreferrer");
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
            <p>
              {olympiad.numQuestions} questions &middot; {olympiad.durationMinutes} minutes &middot; closes for
              everyone at {formatDhakaTime(new Date(closesAtMs).toISOString())}
            </p>
          </div>

          {/* Pinned below the navbar while the window is open, so the time
              left stays in view however far down the answers the student
              has scrolled. Turns red for the last five minutes. */}
          {phase === "open" && (
            <div
              className={`olympiad-exam-timer${closingSoon ? " olympiad-exam-timer--soon" : ""}`}
              role="timer"
              aria-label="Time left in the exam"
            >
              <span className="olympiad-exam-timer-label">Time left</span>
              <span className="olympiad-exam-timer-clock">
                {String(countdown.hours).padStart(2, "0")}:{String(countdown.minutes).padStart(2, "0")}:
                {String(countdown.seconds).padStart(2, "0")}
              </span>
              <span className="olympiad-exam-timer-close">Closes at {formatDhakaClock(closesAtMs)} (Dhaka time)</span>
              {closingSoon && submission && (
                <span className="olympiad-exam-timer-warning" role="status">
                  Make sure every answer below shows &ldquo;Saved&rdquo;, not &ldquo;Unsaved&rdquo;.
                </span>
              )}
            </div>
          )}

          {phase === "not_started" && (
            <div className="olympiad-lock-panel">
              <p className="empty-state">
                This category isn't open yet. It unlocks automatically at{" "}
                {formatDhakaTime(olympiad.startsAt)}.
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
                  placeholder="Access code, e.g. OLY-7K2Q9F1A3B"
                  value={resumeCodeInput}
                  onChange={(e) => setResumeCodeInput(e.target.value)}
                />
                <button className="btn btn-secondary" type="submit">View my answers</button>
              </form>
              {resumeError && <div className="form-msg error">{resumeError}</div>}
            </div>
          )}

          {phase === "open" && !submission && startedElsewhereCode && (
            <div className="olympiad-already-started-notice">
              It looks like you already started this category in this
              browser.{" "}
              <button
                type="button"
                className="text-link"
                onClick={() => navigate(`/mock-olympiad/${slug}/${startedElsewhereCode}`)}
              >
                Resume that submission
              </button>{" "}
              instead of starting a new one, unless this is someone else
              using the same device.
            </div>
          )}

          {phase === "open" && !submission && otherStarted && !switchFrom && (
            <div className="olympiad-choice-panel">
              <h3 style={{ marginTop: 0 }}>You've already started the {otherStarted.name} exam</h3>
              <p>
                Each student can sit only one category. Carry on with your{" "}
                {otherStarted.name} exam, or switch to {olympiad.name} if you chose
                the wrong category. Switching deletes your {otherStarted.name} exam
                and all its answers.
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => navigate(`/mock-olympiad/${otherStarted.slug}/${otherStarted.code}`)}
                >
                  Continue my {otherStarted.name} exam
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => startSwitch(otherStarted)}>
                  Switch to {olympiad.name}
                </button>
              </div>
            </div>
          )}

          {phase === "open" && !submission && switchFrom && (
            <div className="olympiad-already-started-notice">
              Switching to {olympiad.name}: your {switchFrom.name} exam and its
              answers will be deleted when you press Start.{" "}
              <button type="button" className="text-link" onClick={() => setSwitchFrom(null)}>
                Cancel the switch
              </button>
            </div>
          )}

          {phase === "open" && !submission && (!otherStarted || switchFrom) && olympiad.instructions.trim() && (
            <div className="olympiad-instructions-panel">
              <h3 style={{ marginTop: 0 }}>Instructions</h3>
              <FormattedText text={olympiad.instructions} />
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

          {phase === "open" && !submission && (!otherStarted || switchFrom) && (
            <div className="mock-olympiad-grid">
              <div className="olympiad-resume-box">
                <p>Already started on another device?</p>
                <form onSubmit={handleResume} className="olympiad-resume-form">
                  <input
                    type="text"
                    placeholder="Access code, e.g. OLY-7K2Q9F1A3B"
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
                  {conflict && (
                    <div className="olympiad-switch-box">
                      <p style={{ margin: "0 0 8px" }}>
                        <Link to={`/mock-olympiad/${conflict.slug}`} className="text-link">
                          Go to your {conflict.name} exam
                        </Link>{" "}
                        and resume it with its access code. Or, to switch to {olympiad.name},
                        enter your {conflict.name} access code below. Your {conflict.name} exam
                        and its answers will be deleted.
                      </p>
                      <div className="olympiad-resume-form">
                        <input
                          type="text"
                          placeholder={`${conflict.name} access code`}
                          value={switchCodeInput}
                          onChange={(e) => setSwitchCodeInput(e.target.value)}
                        />
                        <button
                          type="button"
                          className="btn btn-secondary"
                          disabled={savingParticulars}
                          onClick={handleSwitchWithCode}
                        >
                          Switch and start
                        </button>
                      </div>
                    </div>
                  )}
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

          {submission && phase === "open" && deviceHold !== "held" && (
            <div className="olympiad-choice-panel">
              {deviceHold === "checking" ? (
                <p className="empty-state">Opening your exam...</p>
              ) : (
                <>
                  <h3 style={{ marginTop: 0 }}>
                    {deviceHold === "busy"
                      ? "Your exam is open on another device"
                      : "Your exam was moved to another device"}
                  </h3>
                  <p>
                    {deviceHold === "busy"
                      ? "An exam can be open on only one device at a time. Close it on the other device and press Try again, or move it to this device. If you move it, the other device stops saving answers."
                      : "This device has stopped saving answers. Anything typed here after the move was not saved. To carry on here instead, move it back. The other device will then stop saving."}
                  </p>
                  {moveError && <div className="form-msg error">{moveError}</div>}
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
                    <button type="button" className="btn btn-primary" disabled={moving} onClick={handleMoveHere}>
                      {moving ? "Moving..." : deviceHold === "busy" ? "Move my exam to this device" : "Move my exam back to this device"}
                    </button>
                    {deviceHold === "busy" && (
                      <button type="button" className="btn btn-secondary" onClick={() => setDeviceHold("checking")}>
                        Try again
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {submission && ((phase === "open" && deviceHold === "held") || phase === "closed") && (
            <>
              <div className="olympiad-access-code">
                Your access code: <strong>{submission.accessCode}</strong>{" "}
                <button type="button" className="btn btn-secondary btn-sm" onClick={copyCode}>
                  {copied ? "Copied!" : "Copy"}
                </button>
                <p>Save this to resume on another device before the window closes.</p>
              </div>

              <div className="mock-olympiad-grid">
                <div className="mock-olympiad-pdf-col">
                  {phase === "open" && pdfUrl && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm mock-olympiad-open-pdf-btn"
                      onClick={openQuestionPaper}
                    >
                      Open question paper in a new tab
                    </button>
                  )}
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
                    const state = answerState[key] ?? EMPTY_ANSWER_STATE;
                    return (
                      <div className="mock-olympiad-answer-row" key={qNum}>
                        <label>Answer to question {qNum}</label>
                        {phase === "closed" ? (
                          <p>{answerInputs[key] || <em>blank</em>}</p>
                        ) : (
                          <div style={{ display: "flex", gap: 8 }}>
                            <input
                              type="text"
                              inputMode="numeric"
                              placeholder="Whole number"
                              aria-label={`Answer to question ${qNum}, whole numbers only`}
                              value={answerInputs[key] ?? ""}
                              onChange={(e) => handleAnswerChange(qNum, e.target.value)}
                              onBlur={() => handleAnswerBlur(qNum)}
                            />
                            {state.status === "error" ? (
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleRetryNow(qNum)}
                              >
                                Retry now
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={state.status === "saving"}
                                onClick={() => handleSaveAnswer(qNum)}
                              >
                                {state.status === "saving" ? "Saving..." : "Save"}
                              </button>
                            )}
                          </div>
                        )}
                        {phase === "open" && (
                          <span className={`mock-olympiad-answer-status mock-olympiad-answer-status--${state.status}`}>
                            {state.status === "saving" && "Saving…"}
                            {state.status === "dirty" && "Unsaved changes"}
                            {state.status === "saved" && state.savedAt && `Saved ${new Date(state.savedAt).toLocaleTimeString()}`}
                            {state.status === "error" && `Couldn't save — retrying… (attempt ${state.retryCount})`}
                            {state.status === "invalid" && "Not saved: whole numbers only, like 42"}
                            {state.status === "idle" && (answerInputs[key] ? `Saved ${submission.updatedAt ? new Date(submission.updatedAt).toLocaleTimeString() : ""}` : "")}
                          </span>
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
