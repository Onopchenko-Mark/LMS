import type { OwnSubmission } from "@/schema/grade.types";

export type SubmissionStatus = "Not submitted" | "Submitted" | "Submitted late" | "Graded";

// True when the submission holds the student's work: files or a comment. Grading a student who
// never submitted, or removing every file, leaves a Grade with neither; like the gradebook and
// deadlines (and utils/grading.ts submitted()), that is not handed in.
export const handedIn = (submission: OwnSubmission | null): submission is OwnSubmission =>
  !!submission && (submission.submissionFiles.length > 0 || Boolean(submission.submissionComments));

// The student's view of their own submission (null: none yet); a mark of -1 means not graded, and
// no mark (grades not released) reads as submitted when there is work.
export const submissionStatus = (submission: OwnSubmission | null): SubmissionStatus =>
  (submission?.mark ?? -1) !== -1 ? "Graded" : !handedIn(submission) ? "Not submitted" : submission.late ? "Submitted late" : "Submitted";

// True once an ISO due date has passed; never without a due date.
export const isPastDue = (due?: string | null, now = new Date()) => Boolean(due) && new Date(due as string) < now;
