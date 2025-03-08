import { BaseMaterial } from "./material.types";

export interface Assignment extends BaseMaterial {
  type: "assignment";
  attachments: { title: string; url: string }[];
}
