import { BaseActivity } from "./activity.types";
import Grade from "./grade.types";
import File from "./file.types";

export default interface Assignment extends BaseActivity {
  _id: string;
  type: "Assignment";
  total: number;
  weight: number;
  createdAt: Date;
  updatedAt: Date;
  files: File[];
  grades: Grade[];
  dueDate?: string;
  description: string;
}
