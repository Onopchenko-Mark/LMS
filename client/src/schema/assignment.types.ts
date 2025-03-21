import { BaseActivity } from "./activity.types";

export default interface Assignment extends BaseActivity {
  type: "Assignment";
  attachments: { title: string; url: string }[];
}
