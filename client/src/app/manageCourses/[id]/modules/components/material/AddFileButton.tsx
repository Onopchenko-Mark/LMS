"use client";

import React, { useState } from "react";
import AddButton from "./AddButton";
import Modal from "@/components/layouts/Modal";
import FileUpload, { MAX_UPLOAD_FILES } from "@/components/Inputs/FileUpload";
import { plural } from "@/utils/quiz";
import Button from "@/components/Buttons/Button";
import { useCourseContext } from "@/context/CourseContext";
import toast from "react-hot-toast";
import handleAxiosError from "@/utils/handleAxiosError";
import { uploadFilesToModule } from "../../../../services/moduleService";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";

type AddFileButtonProps = {
  onInteraction: () => void;
  onInteractionEnd: () => void;
};

const AddFileButton = ({
  onInteraction,
  onInteractionEnd,
}: AddFileButtonProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleAddButtonClick = () => {
    onInteraction();
    setIsModalOpen(true);
  };

  const closeModal = () => {
    onInteractionEnd();
    setIsModalOpen(false);
  };

  return (
    <>
      <AddButton text="Add Files" onClick={handleAddButtonClick} />
      {isModalOpen && <AddFileModal closeModal={closeModal} />}
    </>
  );
};

export default AddFileButton;

type AddMaterialModalProps = {
  closeModal: () => void;
};

// Displays a modal to add a new activity to a course module
const AddFileModal = ({ closeModal }: AddMaterialModalProps) => {
  const { course, currentModule } = useCourseContext();
  const [files, setFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async () => {
    if (!course || !currentModule) return;

    if (!files.length)
      return toast.error("Please select at least one file to upload!");
    if (files.length > MAX_UPLOAD_FILES)
      return toast.error(`You can upload up to ${MAX_UPLOAD_FILES} files at a time.`);

    setIsUploading(true);

    try {
      const uploadedFilesCount = await uploadFilesToModule(
        course._id,
        currentModule._id,
        files
      );

      toast.success(
        `${plural(uploadedFilesCount, "file")} added to module ${currentModule.title}!`
      );

      closeModal();
    } catch (error) {
      handleAxiosError(error);
    }
    setIsUploading(false);
  };

  return (
    <Modal
      title="Add Files"
      closeModal={closeModal}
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
        <FileUpload files={files} setFiles={setFiles} maxFiles={MAX_UPLOAD_FILES} />
      )}
    </Modal>
  );
};
