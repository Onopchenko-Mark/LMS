const UNITS: [string, number][] = [["day", 864e5], ["hour", 36e5], ["minute", 6e4]];

// "due in 2 days", "due in 3 hours", "3 days overdue", "no due date". Under an hour counts whole
// minutes, under a day whole hours, otherwise days rounded to the nearest (47 hours left is
// "due in 2 days"); under a minute either way is "due now". A date-only due
// date ("2026-12-03") ends at the end of that day in UTC-12, the server's lateness rule.
export default function relativeDue(due?: string | Date | null, now = new Date()): string {
  const at = typeof due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(due) ? `${due}T23:59:59.999-12:00` : due;
  const ms = at ? new Date(at).getTime() - now.getTime() : NaN;
  if (Number.isNaN(ms)) return "no due date";
  const unit = UNITS.find(([, size]) => Math.abs(ms) >= size);
  if (!unit) return "due now";
  const n = (unit[0] === "day" ? Math.round : Math.floor)(Math.abs(ms) / unit[1]);
  const amount = `${n} ${unit[0]}${n === 1 ? "" : "s"}`;
  return ms > 0 ? `due in ${amount}` : `${amount} overdue`;
}
