import { CodeLanguage } from "@/app/manageCourses/[id]/exercises/[exerciseId]/_codeEditor/constants";
import Activity, { BaseActivity } from "./activity.types";

export default interface Exercise extends BaseActivity {
  courseId: string;
  language: CodeLanguage;
  starterCode: string;
  testingCode: string;
}

// This is the type of the exercise that is used when creating a new exercise
// It is used to create a FormData object that is sent to the server
export interface InitialExerciseInfo
  extends Omit<Exercise, "_id" | "courseId" | "starterCode" | "testingCode"> {
  starterCode: File | null;
  testingCode: File | null;
}

// Type guard
export const isExercise = (
  activity: Activity["content"]
): activity is Exercise =>
  (activity as Exercise).starterCode !== undefined &&
  (activity as Exercise).testingCode !== undefined &&
  (activity as Exercise).language !== undefined;
