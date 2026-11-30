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
      className="h-fit w-fit rounded-lg bg-lms-purple-500 shadow-medium border border-white/50 backdrop-blur-lg flex justify-center items-center transition hover:scale-105 hover:brightness-105 active:scale-95 disabled:cursor-wait disabled:hover:scale-100 cursor-pointer py-2 px-3"
      onClick={runCode}
      disabled={isRunning}
    >
      <div className="relative flex items-center gap-2">
        {isRunning ? (
          <>
            <Loader2 className="animate-spin text-white/70" size={16} />
            <div className="label-sm text-white">Executing...</div>
          </>
        ) : (
          <>
            <Play
              className="transition-transform hover:scale-110 text-white"
              size={16}
            />
            <div className="label-sm text-white">Run Code</div>
          </>
        )}
      </div>
    </button>
  );
};

export default RunButton;
