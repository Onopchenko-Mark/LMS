import type Grade from "@/schema/grade.types";

export type SubmissionStatus = "Not submitted" | "Submitted" | "Submitted late" | "Graded";

// The student's view of their own submission (null: none yet); a mark of -1 means not graded.
export const submissionStatus = (submission: Grade | null): SubmissionStatus =>
  !submission ? "Not submitted" : submission.mark !== -1 ? "Graded" : submission.late ? "Submitted late" : "Submitted";

// True once an ISO due date has passed; never without a due date.
export const isPastDue = (due?: string | null, now = new Date()) => Boolean(due) && new Date(due as string) < now;
