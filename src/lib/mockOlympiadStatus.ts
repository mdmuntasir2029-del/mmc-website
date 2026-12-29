import type { MockOlympiad } from "./types";

export type MockOlympiadPhase = "not_started" | "open" | "closed";

/** Derived live from the olympiad's own schedule, same idea as
 *  eventPill()/canRegister() in festStatus.ts — the server-side RPC/
 *  storage checks are still the actual authority; this is just what the
 *  UI uses to decide what to render. */
export function olympiadPhase(olympiad: MockOlympiad): MockOlympiadPhase {
  if (olympiad.status !== "published") return "closed";
  const now = Date.now();
  const starts = new Date(olympiad.startsAt).getTime();
  const closes = starts + olympiad.durationMinutes * 60_000;
  if (now < starts) return "not_started";
  if (now > closes) return "closed";
  return "open";
}

export function olympiadClosesAtMs(olympiad: MockOlympiad): number {
  return new Date(olympiad.startsAt).getTime() + olympiad.durationMinutes * 60_000;
}
