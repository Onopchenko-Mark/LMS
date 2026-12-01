"use client";
import { Save } from "lucide-react";
import useEditor from "./EditorContext";

const SaveButton = () => {
  const { exercise, saveCode, saveDescription, selectedFile } = useEditor();

  if (!exercise) return null;

  const handleSave = async () => {
    if (selectedFile === "description") return await saveDescription();

    await saveCode();
  };

  // Don't show the button if the selected file is "ReadMe"
  // because it contains instructions on how to use the editor
  if (selectedFile === "ReadMe") return null;

  return (
    <button type="button" className="flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium text-white/80 ring-1 ring-white/15 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-lms-purple-500" onClick={handleSave}>
      <Save size={16} /> Save {selectedFile === "description" ? "description" : "code"}
    </button>
  );
};

export default SaveButton;
