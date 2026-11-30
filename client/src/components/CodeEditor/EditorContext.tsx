"use client";
import { Monaco } from "@monaco-editor/react";
import { editor } from "monaco-editor";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { LANGUAGE_CONFIG, EditorFile, ReadMeContent } from "./constants";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import toast from "react-hot-toast";
import Exercise from "@/schema/exercise.types";

export interface CodeEditorState {
  exercise: Exercise | undefined | null;
  output: string;
  isRunning: boolean;
  isFileEdited: boolean;
  error: string | null;
  monaco: Monaco | null;
  editor: editor.IStandaloneCodeEditor | null;
  selectedFile: EditorFile;
  setSelectedFile: React.Dispatch<React.SetStateAction<EditorFile>>;
  isInstructor: boolean;
  setIsInstructor: React.Dispatch<React.SetStateAction<boolean>>;

  handleMount: (editor: editor.IStandaloneCodeEditor, monaco: Monaco) => void;
  fetchExercise: (courseId: string, exerciseId: string) => Promise<void>;
  getCode: () => string;
  runCode: () => Promise<void>;
  saveCode: () => Promise<void>;
  revertChanges: () => void;
  onChange: () => void;
  saveDescription: () => Promise<void>;
}

const EditorContext = createContext<CodeEditorState | null>(null);

export const EditorContextProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [isInstructor, setIsInstructor] = useState(false);
  const [exercise, setExercise] = useState<Exercise | undefined | null>(
    undefined
  );
  const [originalExercise, setOriginalExercise] = useState<
    Exercise | undefined | null
  >(undefined);
  const [isFileEdited, setIsFileEdited] = useState(false);
  const [selectedFile, setSelectedFile] = useState<EditorFile>("starterCode");
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [output, setOutput] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [monaco, setMonaco] = useState<Monaco | null>(null);
  const [editor, setEditor] = useState<editor.IStandaloneCodeEditor | null>(
    null
  );

  // When a file is selected, check if the code has been edited
  useEffect(() => {
    if (originalExercise && exercise) {
      const originalCode = originalExercise[selectedFile];
      const editedCode = exercise[selectedFile];
      setIsFileEdited(editedCode !== originalCode);
    }
  }, [originalExercise, exercise, selectedFile]);

  // FUNCTIONS
  // Stable, so the page effect that calls it runs once per exercise (it looped, H7).
  const fetchExercise = useCallback(
    async (courseId: string, exerciseId: string) => {
      try {
        const response = await api.get(
          `/courses/${courseId}/exercises/${exerciseId}`
        );
        const exercise: Exercise = {
          ...response.data,
          courseId: response.data.course,
          // The server sends the hidden tests to staff only
          testingCode: response.data.testingCode ?? "",
          ReadMe: ReadMeContent,
        };
        setOriginalExercise(exercise);
        setExercise(exercise);
      } catch (error) {
        handleAxiosError(error);
        setOriginalExercise(null);
        setExercise(null);
      }
    },
    []
  );

  const onChange = () => {
    const code = getCode();
    setExercise((prevExercise) => {
      if (!prevExercise) return null;
      return {
        ...prevExercise,
        [selectedFile]: code,
      };
    });
  };

  const revertChanges = () => {
    if (!editor || !originalExercise) return;
    editor.setValue(originalExercise[selectedFile]);
    setExercise(originalExercise);
    setIsFileEdited(false);
  };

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
    // (i.e. combines the two files) if the user is an instructor
    const codeToRun =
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
          files: [{ content: codeToRun }],
        }),
      });

      const data = await response.json();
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
  };

  const saveCode = async () => {
    const codeToSave = getCode();

    if (!isInstructor) {
      toast.error("You need to be an instructor to save code.");
      return;
    }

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
        isInstructor,
        setIsInstructor,
        output,
        isRunning,
        isFileEdited,
        error,
        monaco,
        editor,
        handleMount,
        fetchExercise,
        onChange,
        revertChanges,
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
