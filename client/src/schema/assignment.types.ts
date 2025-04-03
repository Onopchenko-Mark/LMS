import Activity, { BaseActivity } from "./activity.types";

export default interface Assignment extends BaseActivity {
  percentOverallGrade: number;
  maxScore: number;
}

// Type guard
export const isAssignment = (
  activity: Activity["content"]
): activity is Assignment =>
  (activity as Assignment).percentOverallGrade !== undefined &&
  (activity as Assignment).maxScore !== undefined;
