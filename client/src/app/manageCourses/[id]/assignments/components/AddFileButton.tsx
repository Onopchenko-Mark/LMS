"use client";

import Assignment from "@/schema/assignment.types";
import { useState } from "react";
import AddButton from "./AddButton";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import Modal from "@/components/layouts/Modal";
import { useCourseContext } from "@/app/manageCourses/CourseContext";
import Button from "@/components/Buttons/Button";
import toast from "react-hot-toast";
import handleAxiosError from "@/utils/handleAxiosError";
import FileUpload from "@/components/Inputs/FileUpload";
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

    setIsUploading(true);

    try {
      const uploadedFilesCount = await uploadFilesToAssignment(
        course._id,
        assignment._id,
        files
      );

      toast.success(
        `${uploadedFilesCount} Files added to assignment ${assignment.title}!`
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
      handleClose={() => setIsModalOpen(false)}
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
        <FileUpload files={files} setFiles={setFiles} />
      )}
    </Modal>
  );
};
