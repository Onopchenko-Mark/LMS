"use client";
import { Plus } from "lucide-react";

const AddModuleButton = () => {
  const handleAddModule = () => {};

  return (
    <div
      className="outline outline-2 outline-lms-purple-500 w-full h-fit rounded-md p-8 flex justify-between items-center cursor-pointer"
      onClick={() => handleAddModule()}
    >
      <h3 className="text-lms-purple-500">New Module</h3>
      <Plus size={48} color="var(--purple-500)" />
    </div>
  );
};

export default AddModuleButton;
