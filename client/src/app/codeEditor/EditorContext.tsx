"use client";
import { Monaco } from "@monaco-editor/react";
import { editor } from "monaco-editor";
import { createContext, useContext, useEffect, useState } from "react";
import { LANGUAGE_CONFIG, LanguageConfig } from "./constants";

export interface CodeEditorState {
  language: string;
  output: string;
  isRunning: boolean;
  error: string | null;
  monaco: Monaco | null;
  editor: editor.IStandaloneCodeEditor | null;

  handleMount: (editor: editor.IStandaloneCodeEditor, monaco: Monaco) => void;
  getCode: () => string;
  runCode: () => Promise<void>;
}

const EditorContext = createContext<CodeEditorState | null>(null);

export const EditorContextProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [language, setLanguage] = useState<keyof LanguageConfig>("python");
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [output, setOutput] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [monaco, setMonaco] = useState<Monaco | null>(null);
  const [editor, setEditor] = useState<editor.IStandaloneCodeEditor | null>(
    null
  );

  // FUNCTIONS
  const getCode = () => editor?.getValue() || "";

  const runCode = async () => {
    const code = getCode();
    console.log(code);

    if (!code) {
      setError("Please enter some code");
      return;
    }

    setIsRunning(true);
    setOutput("");
    setError(null);

    try {
      const runtime = LANGUAGE_CONFIG[language].pistonRuntime;
      // Using the Piston API to run the code
      const response = await fetch("https://emkc.org/api/v2/piston/execute", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          language: runtime.language,
          version: runtime.version,
          files: [{ content: code }],
        }),
      });
      const data = await response.json();

      // API-level errors
      if (data.message) {
        setError(data.message);
        return;
      }

      // compilation errors (for compiled languages like Java)
      if (data.compile && data.compile.code) {
        setError(data.compile.stderr || data.compile.output);
        return;
      }

      // runtime errors (for interpreted languages like Python)
      if (data.run && data.run.code) {
        setError(data.run.stderr || data.run.output);
        return;
      }

      // execution successful
      const output = data.run.output;
      setOutput(output.trim());
    } catch (error) {
      setError("An error occurred while running the code");
    }
    setIsRunning(false);
  };

  const handleMount = (
    editor: editor.IStandaloneCodeEditor,
    monaco: Monaco
  ) => {
    setEditor(editor);
    setMonaco(monaco);
  };

  useEffect(() => {
    // TODO: fetch info from server
  }, []);

  return (
    <EditorContext.Provider
      value={{
        language,
        output,
        isRunning,
        error,
        monaco,
        editor,
        handleMount,
        getCode,
        runCode,
      }}
    >
      {children}
    </EditorContext.Provider>
  );
};

export default function useEditor() {
  const context = useContext(EditorContext);
  if (!context) {
    throw new Error("useEditor must be used within a EditorContextProvider");
  }
  return context;
}
