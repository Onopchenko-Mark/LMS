import type Grade from "@/schema/grade.types";
import { isPastDue, submissionStatus } from "../submissionStatus";

const grade = (fields: Partial<Grade>) => ({ mark: -1, late: false, ...fields }) as Grade;

describe("submissionStatus", () => {
  it.each([
    [null, "Not submitted"],
    [grade({}), "Submitted"],
    [grade({ late: true }), "Submitted late"],
    [grade({ mark: 0 }), "Graded"],
    [grade({ mark: 8, late: true }), "Graded"],
  ])("%p -> %s", (submission, status) => expect(submissionStatus(submission)).toBe(status));
});

describe("isPastDue", () => {
  const now = new Date("2026-12-01T12:00:00Z");
  it("is true only after the due date", () => {
    expect(isPastDue("2026-12-01T11:59:00Z", now)).toBe(true);
    expect(isPastDue("2026-12-01T12:01:00Z", now)).toBe(false);
  });
  it.each([undefined, null, ""])("%p (no due date) is never past due", (due) => expect(isPastDue(due, now)).toBe(false));
});
