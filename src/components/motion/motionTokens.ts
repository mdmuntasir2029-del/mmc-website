/**
 * One easing family for the whole rebrand, so every entrance and scroll
 * moment reads as the same hand. A strong ease-out (fast start, long
 * settle) is what makes large type and photos feel weighty rather than
 * floaty; UI feedback (hover/press) lives in CSS with shorter timings.
 */
export const EASE_OUT_LUXE = [0.22, 1, 0.36, 1] as const;

/** Entrance durations, in seconds. Seen once per visit, so they get room. */
export const DUR = {
  lead: 0.95,
  support: 0.7,
  decoration: 0.5,
} as const;

/**
 * Delays that shrink as the group goes on (choreography: uniform stagger
 * reads as a metronome). Returns seconds for the i-th item.
 */
export function easedStagger(i: number, first = 0.075, decay = 0.88, cap = 0.6) {
  let total = 0;
  let step = first;
  for (let k = 0; k < i; k++) {
    total += step;
    step *= decay;
  }
  return Math.min(total, cap);
}
