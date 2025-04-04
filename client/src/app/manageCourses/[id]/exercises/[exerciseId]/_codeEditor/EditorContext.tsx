"use client";
import { Monaco } from "@monaco-editor/react";
import { editor } from "monaco-editor";
import { createContext, useContext, useEffect, useState } from "react";
import {
  LANGUAGE_CONFIG,
  CodeLanguage,
  EditorFile,
  ReadMeContent,
} from "./constants";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import toast from "react-hot-toast";
import Exercise from "@/schema/exercise.types";

export interface CodeEditorState {
  exercise: Exercise | undefined | null;
  output: string;
  isRunning: boolean;
  error: string | null;
  monaco: Monaco | null;
  editor: editor.IStandaloneCodeEditor | null;
  selectedFile: EditorFile;
  setSelectedFile: React.Dispatch<React.SetStateAction<EditorFile>>;

  handleMount: (editor: editor.IStandaloneCodeEditor, monaco: Monaco) => void;
  fetchExercise: (courseId: string, exerciseId: string) => Promise<void>;
  getCode: () => string;
  runCode: () => Promise<void>;
  saveCode: () => Promise<void>;
  saveDescription: () => Promise<void>;
}

const EditorContext = createContext<CodeEditorState | null>(null);

export const EditorContextProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [exercise, setExercise] = useState<Exercise | undefined | null>(
    undefined
  );
  const [selectedFile, setSelectedFile] = useState<EditorFile>("starterCode");
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [output, setOutput] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [monaco, setMonaco] = useState<Monaco | null>(null);
  const [editor, setEditor] = useState<editor.IStandaloneCodeEditor | null>(
    null
  );

  // When a file is selected, set the editor value to the corresponding code
  useEffect(() => {
    if (editor && exercise)
      editor.setValue(
        selectedFile === "ReadMe" ? ReadMeContent : exercise[selectedFile]
      );
  }, [editor, exercise, selectedFile]);

  // FUNCTIONS
  const getCode = () => editor?.getValue() || "";

  const runCode = async () => {
    const code = getCode();

    if (!code) {
      setError("Please enter some code");
      return;
    }

    if (!exercise) {
      setError("Exercise not found. Cannot run code.");
      return;
    }

    setIsRunning(true);
    setOutput("");
    setError(null);

    // Adds the testing code to the end of the starter code
    // (i.e. combines the two files)
    const completeCode =
      selectedFile === "starterCode"
        ? `${code}\n\n${exercise.testingCode}`
        : `${exercise.starterCode}\n\n${code}`;

    try {
      const runtime = LANGUAGE_CONFIG[exercise.language].pistonRuntime;
      // Using the Piston API to run the code
      const response = await fetch("https://emkc.org/api/v2/piston/execute", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          language: runtime.language,
          version: runtime.version,
          files: [{ content: completeCode }],
        }),
      });

      const data = await response.json();
      console.log(data);
      // API-level errors
      if (data.message) {
        setError(data.message);
      } else if (data.compile && data.compile.code) {
        // compilation errors (for compiled languages like Java)
        setError(data.compile.stderr || data.compile.output);
      } else if (data.run && data.run.code) {
        // runtime errors (for interpreted languages like Python)
        setError(data.run.stderr || data.run.output);
      } else {
        // execution successful
        const output = data.run.output;
        setOutput(output.trim());
      }
    } catch (error) {
      setError("An error occurred while running the code");
      console.error(error);
    }
    setIsRunning(false);
  };

  const handleMount = async (
    editor: editor.IStandaloneCodeEditor,
    monaco: Monaco
  ) => {
    setEditor(editor);
    setMonaco(monaco);
    // loadSavedCode(); // Load saved code when the editor mounts
  };

  const fetchExercise = async (courseId: string, exerciseId: string) => {
    try {
      const response = await api.get(
        `/courses/${courseId}/exercises/${exerciseId}`
      );
      setExercise({
        ...response.data,
        courseId: response.data.course,
      } as Exercise);
    } catch (error) {
      handleAxiosError(error);
      setExercise(null);
    }
  };

  const saveCode = async () => {
    const codeToSave = getCode();

    if (!exercise) {
      setError("Exercise not found. Cannot save code.");
      return;
    }

    try {
      await api.patch(
        `/courses/${exercise.courseId}/exercises/${exercise._id}`,
        {
          [selectedFile]: codeToSave,
        }
      );
      toast.success("Code saved successfully!");
      setExercise((prevExercise) => {
        if (!prevExercise) return null;
        return {
          ...prevExercise,
          [selectedFile]: codeToSave,
        };
      });
    } catch (error) {
      handleAxiosError(error);
    }
  };

  const saveDescription = async () => {
    const description = getCode();
    if (!exercise) {
      setError("Exercise not found. Cannot save code.");
      return;
    }
    try {
      await api.patch(
        `/courses/${exercise.courseId}/exercises/${exercise._id}`,
        {
          description,
        }
      );
      toast.success("Description saved successfully!");
      setExercise((prevExercise) => {
        if (!prevExercise) return null;
        return {
          ...prevExercise,
          description,
        };
      });
    } catch (error) {
      handleAxiosError(error);
    }
  };

  return (
    <EditorContext.Provider
      value={{
        exercise,
        output,
        isRunning,
        error,
        monaco,
        editor,
        handleMount,
        fetchExercise,
        getCode,
        runCode,
        saveCode,
        saveDescription,
        selectedFile,
        setSelectedFile,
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
