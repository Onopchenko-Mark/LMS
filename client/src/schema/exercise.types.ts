import { CodeLanguage } from "@/app/codeEditor/constants";
import { BaseActivity } from "./activity.types";

interface Exercise extends BaseActivity {
  type: "Exercise";
  language: CodeLanguage;
  defaultCode: string;
  testCases: string[];
  solution: string;
}

export default Exercise;
