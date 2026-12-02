// What GET /courses/:id/gradebook (staff) and GET /courses/:id/grades/me (student) send.
// status: graded, submitted (not graded, or not released to the student), missing (past due
// with nothing in) or open. currentGrade is null when no counted item weighs anything.
export type CellStatus = "graded" | "submitted" | "missing" | "open";
export type GradeTotals = { currentGrade: number | null; finalSoFar: number };

export type GradedItem = {
  _id: string;
  kind: "assignment" | "quiz";
  title: string;
  total: number;
  weight: number;
  dueDate: string | null;
  released: boolean;
};
export type GradeCell = { mark: number | null; late: boolean; submitted: boolean; status: CellStatus };

// cells follow items; studentTotals counts released marks only, as the student sees them.
// withdrawn: a user with work in the course who is no longer a student (left, removed, or now a TA;
// listed after the enrolled ones).
export type GradebookRow = {
  _id: string;
  username: string;
  email?: string; // absent for demo viewers
  withdrawn: boolean;
  cells: GradeCell[];
  totals: GradeTotals;
  studentTotals: GradeTotals;
};
export type Gradebook = { items: GradedItem[]; students: GradebookRow[] };

export type MyGrade = GradedItem & GradeCell & { feedback: boolean };
export type MyGrades = { items: MyGrade[]; totals: GradeTotals };
