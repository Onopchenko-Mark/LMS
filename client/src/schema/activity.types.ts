import Assignment from "./assignment.types";
import Exercise from "./exercise.types";
import Quiz from "./quiz.types";
import File from "./file.types";

export type ActivityCategory = "Quiz" | "Assignment" | "Exercise";

// This is the base activity type that is used for all activities
export interface BaseActivity {
  _id: string;
  title: string;
  description?: string;
  dueDate?: string;
  files?: File[];
}

// This is the activity that is returned from the server
export default interface Activity {
  type: ActivityCategory;
  content: Assignment | Quiz | Exercise;
}
