"use client";

import useEditor from "./EditorContext";
import { Loader2, Play } from "lucide-react";

const RunButton = () => {
  const { selectedFile, isRunning, runCode } = useEditor();

  // Don't show the button if the selected file is description or ReadMe
  if (selectedFile === "ReadMe" || selectedFile === "description") return null;

  return (
    <button
      type="button"
      className="flex h-9 items-center gap-2 rounded-lg bg-lms-purple-500 px-3 text-sm font-medium text-white transition-colors hover:bg-lms-purple-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-wait disabled:opacity-80"
      onClick={runCode}
      disabled={isRunning}
    >
      {isRunning ? <Loader2 className="animate-spin" size={16} /> : <Play size={16} />}
      {isRunning ? "Running..." : "Run code"}
    </button>
  );
};

export default RunButton;
