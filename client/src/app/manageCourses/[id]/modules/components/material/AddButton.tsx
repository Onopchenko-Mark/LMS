"use client";

import { Plus } from "lucide-react";

type BaseAddButtonProps = {
  text: string;
  setIsModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

// Acts as a shared style to AddFileButton and AddActivityButton
// to standardize the look and feel of the buttons
const AddButton: React.FC<BaseAddButtonProps> = ({ text, setIsModalOpen }) => {
  return (
    <div
      className="flex items-center gap-2 outline w-fit outline-lms-purple-600 rounded-md py-2 px-3 cursor-pointer button-hover-effect"
      onClick={() => setIsModalOpen(true)}
    >
      <Plus size={24} color="var(--purple-600)" />
      <div className="label-sm text-lms-purple-600">{text}</div>
    </div>
  );
};

export default AddButton;
