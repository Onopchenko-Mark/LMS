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

export const CodeLanguageExtensions: Record<CodeLanguage, string> = {
  python: "py",
  javascript: "js",
  java: "java",
};
