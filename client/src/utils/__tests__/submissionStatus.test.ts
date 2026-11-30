import type { OwnSubmission } from "@/schema/grade.types";
import { isPastDue, submissionStatus } from "../submissionStatus";

const grade = (fields: Partial<OwnSubmission>) => ({ mark: -1, late: false, locked: false, ...fields }) as OwnSubmission;

describe("submissionStatus", () => {
  it.each([
    [null, "Not submitted"],
    [grade({}), "Submitted"],
    [grade({ late: true }), "Submitted late"],
    [grade({ mark: 0 }), "Graded"],
    [grade({ mark: 8, late: true }), "Graded"],
    [grade({ mark: undefined, locked: true }), "Submitted"],
    [grade({ mark: undefined, locked: true, late: true }), "Submitted late"],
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
