"use client";
import React, { useState } from "react";
import AddButton from "./AddButton";
import Modal from "@/components/layouts/Modal";
import Input from "@/components/Inputs/Input";
import FileUpload from "@/components/Inputs/FileUpload";
import Button from "@/components/Buttons/Button";
import Activity from "@/schema/activity.types";
import { addActivityToModule } from "../../moduleService";
import toast from "react-hot-toast";

const AddActivityButton = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <AddButton text="Add Activity" setIsModalOpen={setIsModalOpen} />
      {isModalOpen && <AddActivityModal setIsModalOpen={setIsModalOpen} />}
    </>
  );
};

export default AddActivityButton;

type AddMaterialModalProps = {
  setIsModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

// Displays a modal to add a new activity to a course module
const AddActivityModal: React.FC<AddMaterialModalProps> = ({
  setIsModalOpen,
}) => {
  const [files, setFiles] = useState<File[]>([]);
  const [activityType, setActivityType] = useState<Activity["type"]>("Quiz");

  const handleAddActivity = async () => {
    // TODO: Implement this function once the API route is ready
    // await addActivityToModule("courseId", "moduleId", "title", "description", activityType, files);
    toast.error("This feature is not yet implemented!");
  };

  return (
    <Modal
      title="Add Activity"
      setIsModalOpen={setIsModalOpen}
      footer={<Button text="Add to Module" onClick={handleAddActivity} />}
    >
      <Input name="title" type="text" label="Activity Title" required />
      <Input
        name="activityType"
        type="select"
        label="Activity Type"
        onChange={(e) => setActivityType(e.target.value as Activity["type"])}
        required
        options={[
          {
            label: "Quiz",
            value: "Quiz",
          },
          {
            label: "Assignment",
            value: "Assignment",
          },
        ]}
      />
      <Input name="description" type="textarea" label="Activity Description" />
      <FileUpload files={files} setFiles={setFiles} />
    </Modal>
  );
};
