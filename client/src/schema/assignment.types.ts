import Activity, { BaseActivity } from "./activity.types";
import File from "./file.types";

export default interface Assignment extends BaseActivity {
  total: number;
  weight: number;
  released: boolean; // students see marks and feedback only once released
  createdAt: Date;
  updatedAt: Date;
  grades?: string[]; // submission ids, staff only
  files?: File[];
}

// Type guard
export const isAssignment = (
  activity: Activity["content"]
): activity is Assignment =>
  (activity as Assignment).total !== undefined &&
  (activity as Assignment).weight !== undefined;
