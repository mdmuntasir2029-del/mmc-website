/**
 * A readable message for anything a try/catch can receive. Supabase
 * returns plain objects ({ message, code, details }), not Error instances,
 * so `err instanceof Error` alone hid the real reason behind a generic
 * "Could not save" message.
 */
export function describeError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "object" && err !== null) {
    const e = err as { message?: unknown; details?: unknown };
    if (typeof e.message === "string" && e.message) {
      return typeof e.details === "string" && e.details ? `${e.message} (${e.details})` : e.message;
    }
  }
  return fallback;
}

/** True for Postgres's unique-constraint error (a duplicate value). */
export function isDuplicateError(err: unknown): boolean {
  return typeof err === "object" && err !== null && (err as { code?: unknown }).code === "23505";
}
