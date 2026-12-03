"use client";
import { Monaco } from "@monaco-editor/react";
import { editor } from "monaco-editor";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { EditorFile, ReadMeContent } from "./constants";
import { AxiosError } from "axios";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import toast from "react-hot-toast";
import Exercise from "@/schema/exercise.types";
import { useCourseContext } from "@/context/CourseContext";

export interface CodeEditorState {
  exercise: Exercise | undefined | null;
  // null until a run succeeds; "" when it printed nothing
  output: string | null;
  isRunning: boolean;
  isFileEdited: boolean;
  error: string | null;
  // Why the server refused to run the code (403: not allowed yet, 429: a run limit)
  notice: string | null;
  monaco: Monaco | null;
  editor: editor.IStandaloneCodeEditor | null;
  selectedFile: EditorFile;
  setSelectedFile: React.Dispatch<React.SetStateAction<EditorFile>>;
  isInstructor: boolean;

  handleMount: (editor: editor.IStandaloneCodeEditor, monaco: Monaco) => void;
  fetchExercise: (courseId: string, exerciseId: string) => Promise<void>;
  getCode: () => string;
  runCode: () => Promise<void>;
  saveCode: () => Promise<void>;
  revertChanges: () => void;
  onChange: () => void;
  saveDescription: () => Promise<void>;
}

interface RunResult {
  stage: "compile" | "run";
  ok: boolean;
  output: string;
  exitCode: number | null;
  signal: string | null;
}

const EditorContext = createContext<CodeEditorState | null>(null);

export const EditorContextProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const isInstructor = useCourseContext().role === "instructor";
  const [exercise, setExercise] = useState<Exercise | undefined | null>(
    undefined
  );
  const [originalExercise, setOriginalExercise] = useState<
    Exercise | undefined | null
  >(undefined);
  const [isFileEdited, setIsFileEdited] = useState(false);
  const [selectedFile, setSelectedFile] = useState<EditorFile>("starterCode");
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [output, setOutput] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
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
  // Stable, so the page effect that calls it runs once per exercise (it looped).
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
    const original = originalExercise[selectedFile];
    editor.setValue(original);
    // Only the selected file: other files keep their unsaved edits
    setExercise((prevExercise) =>
      prevExercise ? { ...prevExercise, [selectedFile]: original } : null
    );
    setIsFileEdited(false);
  };

  const getCode = () => editor?.getValue() || "";

  const runCode = async () => {
    if (isRunning) return;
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
    setOutput(null);
    setError(null);
    setNotice(null);

    // The server joins the code with the stored other file (the hidden tests for students,
    // who get back only the verdict, never the program's output)
    try {
      const { data } = await api.post<RunResult>(
        `/courses/${exercise.courseId}/exercises/${exercise._id}/run`,
        { code, file: selectedFile }
      );
      const status = data.signal ?? `exit code ${data.exitCode}`;
      if (data.ok) setOutput(data.output.trim());
      else setError(data.output.trim() || `The ${data.stage} failed (${status})`);
    } catch (error) {
      if (!(error instanceof AxiosError))
        setError("An error occurred while running the code");
      else if ([403, 429].includes(error.response?.status ?? 0))
        setNotice(error.response?.data?.message || error.message);
      else setError(error.response?.data?.message || error.message);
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
      // The saved text is the new baseline for "(edited)" and Revert
      setOriginalExercise((prev) =>
        prev ? { ...prev, [selectedFile]: codeToSave } : prev
      );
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
      setOriginalExercise((prev) => (prev ? { ...prev, description } : prev));
    } catch (error) {
      handleAxiosError(error);
    }
  };

  return (
    <EditorContext.Provider
      value={{
        exercise,
        isInstructor,
        output,
        isRunning,
        isFileEdited,
        error,
        notice,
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
