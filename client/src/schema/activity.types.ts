import Assignment from "./assignment.types";
import Exercise from "./exercise.types";
import Quiz from "./quiz.types";

// MATERIALS
export type ActivityCategory = "Quiz" | "Assignment" | "Exercise";

export interface BaseActivity {
  type: ActivityCategory;
  title: string;
  description?: string;
  dueDate?: string;
}

// Generic Material Type
type Activity = Assignment | Quiz | Exercise;
export default Activity;
