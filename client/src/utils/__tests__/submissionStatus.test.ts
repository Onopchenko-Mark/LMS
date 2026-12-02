import type { OwnSubmission } from "@/schema/grade.types";
import { handedIn, isPastDue, submissionStatus } from "../submissionStatus";

const file = { _id: "f1", filename: "work.txt", contentType: "text/plain", url: "/files/f1" };
const grade = (fields: Partial<OwnSubmission>) =>
  ({ mark: -1, late: false, locked: false, submissionFiles: [file], submissionComments: "", ...fields }) as OwnSubmission;
const empty = { submissionFiles: [], submissionComments: "" };

describe("submissionStatus", () => {
  it.each([
    [null, "Not submitted"],
    [grade({}), "Submitted"],
    [grade({ late: true }), "Submitted late"],
    [grade({ mark: 0 }), "Graded"],
    [grade({ mark: 8, late: true }), "Graded"],
    [grade({ mark: undefined, locked: true }), "Submitted"],
    [grade({ mark: undefined, locked: true, late: true }), "Submitted late"],
    [grade({ ...empty }), "Not submitted"],
    [grade({ ...empty, late: true }), "Not submitted"],
    [grade({ ...empty, mark: undefined, locked: true }), "Not submitted"],
    [grade({ ...empty, mark: 0, locked: true }), "Graded"],
    [grade({ submissionFiles: [], submissionComments: "see repo link" }), "Submitted"],
    [grade({ submissionFiles: [], submissionComments: "x", late: true }), "Submitted late"],
  ])("%p -> %s", (submission, status) => expect(submissionStatus(submission)).toBe(status));
});

describe("handedIn", () => {
  it("needs files or a comment", () => {
    expect(handedIn(null)).toBe(false);
    expect(handedIn(grade({}))).toBe(true);
    expect(handedIn(grade({ submissionFiles: [], submissionComments: "x" }))).toBe(true);
    expect(handedIn(grade({ ...empty }))).toBe(false);
  });
});

describe("isPastDue", () => {
  const now = new Date("2026-12-01T12:00:00Z");
  it("is true only after the due date", () => {
    expect(isPastDue("2026-12-01T11:59:00Z", now)).toBe(true);
    expect(isPastDue("2026-12-01T12:01:00Z", now)).toBe(false);
  });
  it.each([undefined, null, ""])("%p (no due date) is never past due", (due) => expect(isPastDue(due, now)).toBe(false));
});
