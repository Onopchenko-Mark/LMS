"use client";
import { Undo2 } from "lucide-react";
import useEditor from "./EditorContext";

const RevertButton = () => {
  const { revertChanges } = useEditor();
  return (
    <div
      className="h-fit w-fit rounded-lg bg-gray-800/50 shadow-medium border border-white/50 backdrop-blur-lg flex justify-center items-center transition hover:scale-105 hover:brightness-105 active:scale-95 cursor-pointer py-2 px-3"
      onClick={revertChanges}
    >
      <div className="relative flex items-center gap-2">
        <Undo2
          className="transition-transform hover:scale-110 text-white"
          size={16}
        />
        <div className="label-sm text-white">Revert Changes</div>
      </div>
    </div>
  );
};

export default RevertButton;
