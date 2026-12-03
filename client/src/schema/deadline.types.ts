// What GET /deadlines sends: the work due in the caller's courses, with their role in each.
// As a student, their own status (late: past due with nothing handed in; graded: the mark is
// visible to the student) and a link to the student page; as staff, no status and a link to the
// manage page.
export type DeadlineStatus = "not started" | "submitted" | "late" | "graded";

export type Deadline = {
  _id: string;
  kind: "assignment" | "quiz";
  title: string;
  dueDate: string;
  course: { _id: string; title: string };
  url: string;
} & ({ role: "student"; status: DeadlineStatus } | { role: "instructor" | "ta"; status?: undefined });

// What GET /deadlines/to-grade sends: per assignment in the courses the caller teaches or assists
// in, the handed-in submissions without a mark and how many of them were late.
export type ToGrade = {
  _id: string;
  title: string;
  dueDate: string | null;
  course: { _id: string; title: string };
  url: string;
  role: "instructor" | "ta";
  ungraded: number;
  late: number;
};
