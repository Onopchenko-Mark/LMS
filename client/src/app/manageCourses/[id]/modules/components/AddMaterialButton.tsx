"use client";
import IconButton from "@/components/Buttons/IconButton";
import { Plus } from "lucide-react";
import React, { useState } from "react";

const AddMaterialButton = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  // const handleAddMaterial = () => {
  //   setIsModalOpen(true);
  // };

  return (
    <>
      {isModalOpen && <AddMaterialModal setIsModalOpen={setIsModalOpen} />}
      <div className="flex items-center gap-2 outline w-fit outline-lms-purple-600 rounded-md py-2 px-3 cursor-pointer">
        <Plus size={24} color="var(--purple-600)" />
        <div className="label-sm text-lms-purple-600">Add Material</div>
      </div>
    </>
  );
};

export default AddMaterialButton;

type AddMaterialModalProps = {
  setIsModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

const AddMaterialModal: React.FC<AddMaterialModalProps> = ({
  setIsModalOpen,
}) => {
  return (
    <div
      className="fixed inset-0 backdrop-blur-sm justify-center items-center gap-2.5 inline-flex z-50 py-12"
      style={{
        background:
          "radial-gradient(105.86% 61.37% at 50% 50%, rgba(0, 0, 0, 0.60) 0%, rgba(58, 58, 58, 0.60) 100%)",
      }}
    >
      <div className="px-24 w-[35vw] max-h-[80vh] py-12 bg-white rounded-2xl flex-col justify-start items-center gap-12 inline-flex overflow-y-scroll relative no-scrollbar">
        <IconButton
          onClick={() => setIsModalOpen(false)}
          icon={"close"}
          className="absolute top-4 right-4"
        />
        <h3 className="w-full text-center">Add Material</h3>
        {/* TODO: once material endpoints are done */}
      </div>
    </div>
  );
};
