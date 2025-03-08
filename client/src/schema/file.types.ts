import { BaseMaterial } from "./material.types";

export interface File extends BaseMaterial {
  type: "file";
  url: string;
}
