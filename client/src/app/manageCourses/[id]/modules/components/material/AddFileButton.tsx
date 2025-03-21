"use client";
import IconButton from "@/components/Buttons/IconButton";
import React, { useState } from "react";
import AddButton from "./AddButton";
import Modal from "@/components/layouts/Modal";
import FileUpload from "@/components/Inputs/FileUpload";
import Button from "@/components/Buttons/Button";
import api from "@/utils/axiosInstance";
import { useCourseContext } from "@/app/manageCourses/CourseContext";
import Module from "@/schema/module.types";
import toast from "react-hot-toast";
import handleAxiosError from "@/utils/handleAxiosError";
import { uploadFilesToModule } from "../../moduleService";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";

type AddFileButtonProps = {
  module: Module;
};

const AddFileButton = ({ module }: AddFileButtonProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <AddButton text="Add Files" setIsModalOpen={setIsModalOpen} />
      {isModalOpen && (
        <AddFileModal setIsModalOpen={setIsModalOpen} module={module} />
      )}
    </>
  );
};

export default AddFileButton;

type AddMaterialModalProps = {
  module: Module;
  setIsModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

// Displays a modal to add a new activity to a course module
const AddFileModal = ({ setIsModalOpen, module }: AddMaterialModalProps) => {
  const [files, setFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const { course, fetchCourse } = useCourseContext();

  const handleFileUpload = async () => {
    if (!course) return;

    if (!files.length)
      return toast.error("Please select at least one file to upload!");

    setIsUploading(true);

    try {
      const uploadedFilesCount = await uploadFilesToModule(
        course._id,
        module._id,
        files
      );

      toast.success(
        `${uploadedFilesCount} Files added to module ${module.title}!`
      );
      fetchCourse(course._id);
      setIsModalOpen(false);
    } catch (error) {
      handleAxiosError(error);
    }
    setIsUploading(false);
  };

  return (
    <Modal
      title="Add Files"
      setIsModalOpen={setIsModalOpen}
      footer={
        <Button
          text="Add to Module"
          disabled={isUploading}
          onClick={handleFileUpload}
        />
      }
    >
      {isUploading ? (
        <LoadingSpinner
          text="Uploading Files..."
          className="w-full h-full flex items-center justify-center flex-col gap-4 p-4"
        />
      ) : (
        <FileUpload files={files} setFiles={setFiles} />
      )}
    </Modal>
  );
};
