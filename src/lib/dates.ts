// Request dates are whole days written as `YYYY-MM-DD`, never times. They are compared as
// strings or at UTC midnight, so the user's timezone cannot shift a day.

const DAY_MS = 24 * 60 * 60 * 1000;

/** Today in the user's own calendar (not UTC), as `YYYY-MM-DD`. */
export function todayISO(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function toUtcMs(value: string): number {
  return Date.parse(`${value}T00:00:00.000Z`);
}

/** True for a real calendar day. Rejects `2026-02-31`, which `Date` would quietly turn into March 3rd. */
export function isRealDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = toUtcMs(value);
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === value;
}

/** How many days a range covers, counting both ends: the 5th to the 7th is 3 days. */
export function countDays(start: string, end: string): number {
  return Math.round((toUtcMs(end) - toUtcMs(start)) / DAY_MS) + 1;
}
