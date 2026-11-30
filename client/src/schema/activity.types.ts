import Assignment from "./assignment.types";
import Exercise from "./exercise.types";
import Quiz from "./quiz.types";

export type ActivityCategory = "Quiz" | "Assignment" | "Exercise";
// The URL segment of each kind.
export const ACTIVITY_PATHS: Record<ActivityCategory, string> = { Quiz: "quizzes", Assignment: "assignments", Exercise: "exercises" };

// This is the base activity type that is used for all activities
export interface BaseActivity {
  _id: string;
  title: string;
  description: string;
  dueDate?: string | null; // ISO date-time; null = no due date
}

// This is the activity that is returned from the server
export default interface Activity {
  type: ActivityCategory;
  content: Assignment | Quiz | Exercise;
}
