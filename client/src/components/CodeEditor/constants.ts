// LANGUAGE
interface LanguageDetails {
  id: string;
  label: string;
  logoPath: string;
  monacoLanguage: string;
  pistonRuntime: {
    language: string;
    version: string;
  };
}

export type CodeLanguage = "javascript" | "python" | "java";

type LanguageConfig = Record<CodeLanguage, LanguageDetails>;

export const LANGUAGE_CONFIG: LanguageConfig = {
  javascript: {
    id: "javascript",
    label: "JavaScript",
    logoPath: "/javascript.png",
    pistonRuntime: { language: "javascript", version: "18.15.0" },
    monacoLanguage: "javascript",
  },
  python: {
    id: "python",
    label: "Python",
    logoPath: "/python.png",
    pistonRuntime: { language: "python", version: "3.10.0" },
    monacoLanguage: "python",
  },
  java: {
    id: "java",
    label: "Java",
    logoPath: "/java.png",
    pistonRuntime: { language: "java", version: "15.0.2" },
    monacoLanguage: "java",
  } as const,
};

export type SupportedFileTypes = "text" | "markdown" | CodeLanguage;

// Files that are present in the editor
export type EditorFile =
  | "starterCode"
  | "testingCode"
  | "description"
  | "ReadMe";

export const ReadMeContent = `Welcome to the code editing environment!
Here you can write exercise code for your students.

You can use the following files:
The starter code is the code that your students will start with.
The testing code is invisible to your students and once they submit the
exercise will run automatically to test their code by appending the
contents of the testing code to the student's code.

The description.txt is the description of the exercise, feel free to edit
it as you wish.
Enjoy!`;
