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
    <div
      className="h-fit w-fit rounded-lg bg-gray-800/50 shadow-medium border border-white/50 backdrop-blur-lg flex justify-center items-center transition hover:scale-105 hover:brightness-105 active:scale-95 cursor-pointer py-2 px-3"
      onClick={handleSave}
    >
      <div className="relative flex items-center gap-2">
        <Save
          className="transition-transform hover:scale-110 text-white"
          size={16}
        />
        <div className="label-sm text-white">
          Save {selectedFile === "description" ? "Description" : "Code"}
        </div>
      </div>
    </div>
  );
};

export default SaveButton;
