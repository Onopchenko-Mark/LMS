"use client";
import { Undo2 } from "lucide-react";
import useEditor from "./EditorContext";

const RevertButton = () => {
  const { revertChanges } = useEditor();
  return (
    <button type="button" className="flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-white/80 ring-1 ring-white/15 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-lms-purple-500" onClick={revertChanges}>
      <Undo2 size={16} /> Revert changes
    </button>
  );
};

export default RevertButton;
