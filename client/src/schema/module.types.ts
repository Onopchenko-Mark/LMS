import { Material } from "./material.types";

// MODULE
export interface Module {
  title: string;
  description?: string;
  materials: Material[];
}
