import relativeDue from "./relativeDue";

// <input type="datetime-local"> holds local wall-clock time without an offset ("2026-12-03T23:59").
// toLocalInput turns a stored due date into that form; toDueIso turns the input back into an ISO
// instant (the browser's offset applied). "" means no due date.
export function toLocalInput(due?: string | null): string {
  if (!due) return "";
  const date = new Date(due);
  return new Date(date.getTime() - date.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
}
export const toDueIso = (local: string) => (local ? new Date(local).toISOString() : "");

// <input type="date"> takes "YYYY-MM-DD". Course dates are stored as UTC midnight of the chosen
// day, so the UTC calendar date is the date the instructor picked. "" means no date.
export const toDateInput = (date?: string | null) => (date ? date.slice(0, 10) : "");

export const isPastDue = (due?: string | null, now = new Date()) => !!due && new Date(due) < now;

// "Dec 3, 2026, 11:59 PM" in the viewer's time zone.
export const formatDateTime = (date: string) => new Date(date).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

// "Dec 3, 2026, 11:59 PM (due in 2 days)", or "No due date".
export const dueLabel = (due?: string | null, now = new Date()) =>
  due ? `${formatDateTime(due)} (${relativeDue(due, now)})` : "No due date";
