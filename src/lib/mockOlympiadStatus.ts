import type { MockOlympiad } from "./types";

export type MockOlympiadPhase = "not_started" | "open" | "closed";

/** Derived from the olympiad's own schedule against `now` — same idea as
 *  eventPill()/canRegister() in festStatus.ts. `now` must come from a
 *  server-synced clock (see useServerNow()), not a bare Date.now(): the
 *  server-side RPC/storage checks are still the actual authority, but a
 *  visitor's device clock can be wrong or deliberately changed, and this
 *  is what decides what the UI shows (and which Save buttons render), so
 *  it needs to agree with the server. */
export function olympiadPhase(olympiad: MockOlympiad, now: number): MockOlympiadPhase {
  if (olympiad.status !== "published") return "closed";
  const starts = new Date(olympiad.startsAt).getTime();
  const closes = starts + olympiad.durationMinutes * 60_000;
  if (now < starts) return "not_started";
  if (now > closes) return "closed";
  return "open";
}

export function olympiadClosesAtMs(olympiad: MockOlympiad): number {
  return new Date(olympiad.startsAt).getTime() + olympiad.durationMinutes * 60_000;
}

/** The olympiad's scheduled start, always shown in Asia/Dhaka local time
 *  regardless of the visitor's own device/locale — the schedule was
 *  announced in Dhaka time, so it should read the same for everyone. */
/** Just the clock time in Bangladesh, e.g. "9:30 PM". */
export function formatDhakaClock(ms: number): string {
  return new Date(ms).toLocaleTimeString("en-US", {
    timeZone: "Asia/Dhaka",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatDhakaTime(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  }) + " (Dhaka time)";
}
