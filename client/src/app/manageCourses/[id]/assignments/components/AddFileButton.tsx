"use client";

import Assignment from "@/schema/assignment.types";
import { useState } from "react";
import AddButton from "./AddButton";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import Modal from "@/components/layouts/Modal";
import { useCourseContext } from "@/context/CourseContext";
import Button from "@/components/Buttons/Button";
import toast from "react-hot-toast";
import handleAxiosError from "@/utils/handleAxiosError";
import FileUpload, { MAX_UPLOAD_FILES } from "@/components/Inputs/FileUpload";
import { plural } from "@/utils/quiz";
import { uploadFilesToAssignment } from "../../../services/assignmentService";

type AddFileButtonProps = {
  assignment: Assignment;
};

const AddFileButton = ({ assignment }: AddFileButtonProps) => {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  return (
    <>
      <AddButton text="Add Files" setIsModalOpen={setIsModalOpen} />
      {isModalOpen && (
        <AddFileModal setIsModalOpen={setIsModalOpen} assignment={assignment} />
      )}
    </>
  );
};

export default AddFileButton;

type AddMaterialModalProps = {
  assignment: Assignment;
  setIsModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

const AddFileModal = ({
  setIsModalOpen,
  assignment,
}: AddMaterialModalProps) => {
  const [files, setFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const { course, fetchCourse } = useCourseContext();

  const handleFileUpload = async () => {
    if (!course) return;

    if (!files.length)
      return toast.error("Please select at least one file to upload!");
    if (files.length > MAX_UPLOAD_FILES)
      return toast.error(`You can upload up to ${MAX_UPLOAD_FILES} files at a time.`);

    setIsUploading(true);

    try {
      const uploadedFilesCount = await uploadFilesToAssignment(
        course._id,
        assignment._id,
        files
      );

      toast.success(
        `${plural(uploadedFilesCount, "file")} added to assignment ${assignment.title}!`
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
      title={"Add Files"}
      closeModal={() => setIsModalOpen(false)}
      footer={
        <Button
          text="Add to Assignment"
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
