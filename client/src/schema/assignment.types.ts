import { BaseActivity } from "./activity.types";
import Grade from "./grade.types";

export default interface Assignment extends BaseActivity {
  type: "Assignment";
  total: number;
  weight?: number;
  createdAt: Date;
  updatedAt: Date;
  files?: File[];
  grades?: Grade[];
}
