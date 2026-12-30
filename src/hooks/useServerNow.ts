import { useEffect, useState } from "react";
import * as db from "../lib/db";

/**
 * "Now", kept in step with the server's clock instead of the visitor's
 * device clock — a wrong or deliberately-changed device clock must not
 * change whether the exam looks open or closed. Works by fetching the
 * server's current time once, remembering it as an offset from
 * `Date.now()`, then re-deriving "now" from that offset every tick
 * (re-syncing periodically to correct for drift over a long session).
 * If the sync call ever fails, the previous offset is kept — defaulting
 * to 0 (the device clock) the very first time, rather than breaking the
 * countdown entirely.
 */
export function useServerNow(tickMs = 1000, resyncMs = 60_000): number {
  const [offsetMs, setOffsetMs] = useState(0);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function sync() {
      try {
        const serverMs = await db.getServerTimeMs();
        if (!cancelled) setOffsetMs(serverMs - Date.now());
      } catch {
        // Keep the previous offset.
      }
    }
    sync();
    const resyncId = setInterval(sync, resyncMs);
    return () => {
      cancelled = true;
      clearInterval(resyncId);
    };
  }, [resyncMs]);

  useEffect(() => {
    const tickId = setInterval(() => setTick((t) => t + 1), tickMs);
    return () => clearInterval(tickId);
  }, [tickMs]);

  // `tick` is read only to force a re-render each second; the actual
  // value always comes from the live clock plus the synced offset.
  void tick;
  return Date.now() + offsetMs;
}
