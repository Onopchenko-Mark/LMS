import { Assignment } from "./assignment.types";
import { File } from "./file.types";
import { Quiz } from "./quiz.types";

// MATERIALS
export type MaterialCategory = "file" | "quiz" | "assignment";

export interface BaseMaterial {
  type: MaterialCategory;
  title: string;
  description?: string;
  dueDate?: string;
}

// Generic Material Type
export type Material = Assignment | Quiz | File;
