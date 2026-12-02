import type Grade from "@/schema/grade.types";
import type { User } from "@/schema/user.types";

export type SubmissionRow = { student: User; submission: Grade | null };

const studentOf = ({ student }: Grade) => (typeof student === "string" ? student : student._id);

// One row per enrolled student, in roster order, with their submission (null: none).
export const submissionRows = (students: User[], submissions: Grade[]): SubmissionRow[] => {
  const byStudent = new Map(submissions.map((s) => [studentOf(s), s]));
  return students.map((student) => ({ student, submission: byStudent.get(student._id) ?? null }));
};

// The student's own work, or null when there is none or staff created it by grading (no files, no comment).
export const submitted = (submission: Grade | null) =>
  submission && (submission.submissionFiles.length || submission.submissionComments) ? submission : null;

export const isGraded = (submission: Grade | null) => !!submission && submission.mark !== -1;

// The mark field as typed: "" is valid (no mark: GradeModal leaves an ungraded mark alone and removes
// an existing one), otherwise a number from 0 to total.
export function markError(value: string, total: number): string | null {
  const mark = Number(value);
  return !value.trim() || (mark >= 0 && mark <= total) ? null : `Enter a mark from 0 to ${total}.`;
}
