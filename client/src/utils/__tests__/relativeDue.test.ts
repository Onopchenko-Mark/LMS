import relativeDue, { activityDueLabel } from "../relativeDue";

const now = new Date("2026-12-01T12:00:00Z");
const at = (hours: number) => new Date(now.getTime() + hours * 36e5);

describe("relativeDue", () => {
  // Whole minutes under an hour, whole hours under a day, then days rounded to the nearest.
  it.each([
    [at(0), "due now"],
    [at(0.5 / 60), "due now"],
    [at(1 / 60), "due in 1 minute"],
    [at(0.25), "due in 15 minutes"],
    [at(59.9 / 60), "due in 59 minutes"],
    [at(1), "due in 1 hour"],
    [at(3), "due in 3 hours"],
    [at(23.99), "due in 23 hours"],
    [at(24), "due in 1 day"],
    [at(35.9), "due in 1 day"],
    [at(36), "due in 2 days"],
    [at(47), "due in 2 days"],
    [at(48), "due in 2 days"],
    [at(-0.5 / 60), "due now"],
    [at(-59.9 / 60), "59 minutes overdue"],
    [at(-1), "1 hour overdue"],
    [at(-23.99), "23 hours overdue"],
    [at(-24), "1 day overdue"],
    [at(-36), "2 days overdue"],
    [at(-47), "2 days overdue"],
    [at(-72), "3 days overdue"],
  ])("%s -> %s", (due, label) => expect(relativeDue(due, now)).toBe(label));

  it("accepts ISO strings", () => expect(relativeDue("2026-12-03T12:00:00Z", now)).toBe("due in 2 days"));

  // A date-only due date ends at 11:59:59.999Z the next day (23:59:59.999 in UTC-12).
  it.each([
    ["2026-12-01", "due in 23 hours"],
    ["2026-12-03", "due in 3 days"],
    ["2026-11-29", "1 day overdue"],
    ["2026-11-27", "3 days overdue"],
  ])("date-only %s -> %s", (due, label) => expect(relativeDue(due, now)).toBe(label));

  it.each([undefined, null, "", "not a date"])("%p -> no due date", (due) =>
    expect(relativeDue(due, now)).toBe("no due date"));
});

describe("activityDueLabel", () => {
  // "overdue" only for missing work; handed-in work shows its status, an unknown status the due time.
  it.each([
    [at(-72), "submitted", "Submitted"],
    [at(-72), "graded", "Graded"],
    [at(-72), "missing", "3 days overdue"],
    [at(-72), undefined, "was due 3 days ago"],
    [at(-1), undefined, "was due 1 hour ago"],
    [at(-72), "open", "was due 3 days ago"],
    [at(48), undefined, "due in 2 days"],
    [at(48), "submitted", "due in 2 days"],
    [at(48), "open", "due in 2 days"],
    [at(0), undefined, "due now"],
  ] as const)("%s %p -> %s", (due, status, label) => expect(activityDueLabel(due, status, now)).toBe(label));
});
