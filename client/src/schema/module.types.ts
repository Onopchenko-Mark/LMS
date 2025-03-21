import Activity from "./activity.types";
import File from "./file.types";

// MODULE
export default interface Module {
  _id: string;
  title: string;
  description?: string;
  files: File[];
  activities: Activity[];
}
