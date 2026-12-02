import { dueLabel, formatDateTime, isPastDue, toDateInput, toDueIso, toLocalInput } from "../dueDate";

describe("due date helpers", () => {
  const due = "2026-12-03T10:15:00.000Z";

  it("round-trips a due date through the datetime-local value", () => {
    expect(toLocalInput(due)).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(toDueIso(toLocalInput(due))).toBe(due);
  });

  it("reads the local value in the browser's time zone", () => {
    const local = "2026-12-03T23:59";
    expect(new Date(toDueIso(local)).getTime()).toBe(new Date(2026, 11, 3, 23, 59).getTime());
  });

  it.each([undefined, null, ""])("%p is no due date", (empty) => {
    expect(toLocalInput(empty)).toBe("");
    expect(dueLabel(empty)).toBe("No due date");
  });
  it("an empty input clears the due date", () => expect(toDueIso("")).toBe(""));

  it("labels the local date with the relative time", () => {
    const label = dueLabel(due, new Date("2026-12-01T10:15:00.000Z"));
    expect(label).toContain("2026");
    expect(label).toMatch(/ \(due in 2 days\)$/);
    expect(label.startsWith(formatDateTime(due))).toBe(true);
  });

  it("isPastDue is false without a due date and true only after it", () => {
    const at = new Date(due);
    expect(isPastDue(null, at)).toBe(false);
    expect(isPastDue(due, at)).toBe(false);
    expect(isPastDue(due, new Date(at.getTime() + 1))).toBe(true);
  });

  it.each([
    ["2026-01-10T00:00:00.000Z", "2026-01-10"],
    ["2026-01-10T23:59:00.000Z", "2026-01-10"],
    ["2026-01-10", "2026-01-10"],
  ])("a course date %p shows as the UTC calendar day", (date, day) => expect(toDateInput(date)).toBe(day));
  it.each([undefined, null, ""])("%p is no course date", (empty) => expect(toDateInput(empty)).toBe(""));
});
