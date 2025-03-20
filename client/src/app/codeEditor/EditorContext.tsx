"use client";
import { Monaco } from "@monaco-editor/react";
import { editor } from "monaco-editor";
import { createContext, useContext, useEffect, useState } from "react";
import { LANGUAGE_CONFIG, LanguageConfig } from "./constants";
import api from "@/utils/axiosInstance";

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
  saveCode: () => Promise<void>;
  loadSavedCode: () => Promise<void>;
  loadedCode: string | null; // Add loadedCode to the interface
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
  const [loadedCode, setLoadedCode] = useState<string | null>(null); // State for loaded code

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
    loadSavedCode(); // Load saved code when the editor mounts
  };

  const saveCode = async () => {
    const codeToSave = getCode();
    try {
      const response = await api.post("/save-code", {
        language: language,
        code: codeToSave,
      });

      if (response.status === 200) {
        console.log("Code saved:", response.data.message);
        // Optionally, show a success message to the user
      } else {
        console.error(
          "Error saving code:",
          response.data?.error || "Failed to save code"
        );
        // Optionally, show an error message to the user
      }
    } catch (error) {
      console.error(
        "Error saving code:",
        error instanceof Error ? error.message : "Network error"
      );
      // Optionally, show a network error message
    }
  };

  const loadSavedCode = async () => {
    try {
      const response = await api.get("/saved-code");

      if (response.status === 200) {
        const data = response.data;
        if (data.savedCode) {
          setLoadedCode(data.savedCode); // Set the loaded code in the state
        }
        if (
          data.savedLanguage &&
          LANGUAGE_CONFIG.hasOwnProperty(data.savedLanguage)
        ) {
          setLanguage(data.savedLanguage);
        } else if (data.savedLanguage) {
          console.warn(
            `Saved language "${data.savedLanguage}" is not in LANGUAGE_CONFIG.`
          );
        }
      } else {
        console.error(
          "Error loading saved code:",
          response.data?.error || "Failed to load saved code"
        );
      }
    } catch (error) {
      console.error(
        "Error loading saved code:",
        (error instanceof Error &&
          "response" in error &&
          (error as any).response?.data?.error) ||
          (error instanceof Error && error.message) ||
          "Network error"
      );
    }
  };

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
        saveCode,
        loadSavedCode,
        loadedCode, // Expose loadedCode to the context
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
