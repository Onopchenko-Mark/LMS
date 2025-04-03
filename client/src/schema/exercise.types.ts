import { CodeLanguage } from "@/app/manageCourses/[id]/exercises/[exerciseId]/_codeEditor/constants";
import Activity, { BaseActivity } from "./activity.types";

export default interface Exercise extends BaseActivity {
  courseId: string;
  language: CodeLanguage;
  starterCode: string;
  testingCode: string;
}

// Type guard
export const isExercise = (
  activity: Activity["content"]
): activity is Exercise =>
  (activity as Exercise).starterCode !== undefined &&
  (activity as Exercise).testingCode !== undefined &&
  (activity as Exercise).language !== undefined;
