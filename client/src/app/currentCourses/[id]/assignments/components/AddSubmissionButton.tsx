"use client";

import { useCourseContext } from "@/app/currentCourses/CourseContext";
import AddButton from "@/app/manageCourses/[id]/assignments/components/AddButton";
import FileUpload from "@/components/Inputs/FileUpload";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import Modal from "@/components/layouts/Modal";
import handleAxiosError from "@/utils/handleAxiosError";
import { useState } from "react";
import toast from "react-hot-toast";
import { addSubmissionToAssignment } from "../assignmentService";
import Assignment from "@/schema/assignment.types";
import Button from "@/components/Buttons/Button";

type AddSubmissionButtonProps = {
  assignment: Assignment;
};

const AddSubmissionButton = ({ assignment }: AddSubmissionButtonProps) => {
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  return (
    <>
      <AddButton text="Add Submission" setIsModalOpen={setIsModalOpen} />
      {isModalOpen && (
        <AddSubmissionModal
          setIsModalOpen={setIsModalOpen}
          assignment={assignment}
        />
      )}
    </>
  );
};

export default AddSubmissionButton;

type AddSubmissionModalProps = {
  setIsModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  assignment: Assignment;
};

const AddSubmissionModal = ({
  setIsModalOpen,
  assignment,
}: AddSubmissionModalProps) => {
  const [files, setFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const { course, fetchCourse } = useCourseContext();

  const handleFileUpload = async () => {
    if (!course) return;

    if (!files.length) {
      return toast.error("Please select at least one file to upload!");
    }

    setIsUploading(true);

    try {
      const uploadedFilesCount = await addSubmissionToAssignment(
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
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Modal
      title={"Add Submission"}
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
