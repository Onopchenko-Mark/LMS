// What GET /deadlines sends: the caller's own work in the courses they take as a student.
// late: past due with nothing handed in; graded: the mark is visible to the student.
export type DeadlineStatus = "not started" | "submitted" | "late" | "graded";

export type Deadline = {
  _id: string;
  kind: "assignment" | "quiz";
  title: string;
  dueDate: string;
  course: { _id: string; title: string };
  url: string;
  status: DeadlineStatus;
};
