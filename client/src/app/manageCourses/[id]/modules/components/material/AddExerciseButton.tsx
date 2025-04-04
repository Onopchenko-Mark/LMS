"use client";
import { useState } from "react";
import AddButton from "./AddButton";

// import { ActivityCategory } from "@/schema/activity.types";
// import {
//   FileQuestion as QuizIcon,
//   FlaskConical as ExerciseIcon,
//   ClipboardList as AssignmentIcon,
// } from "lucide-react";
import AddExerciseModal from "./modals/AddExerciseModal";

type AddActivityButtonProps = {
  onInteraction: () => void;
  onInteractionEnd: () => void;
};

const AddExerciseButton = ({
  onInteraction,
  onInteractionEnd,
}: AddActivityButtonProps) => {
  const [showModal, setShowModal] = useState(false);

  const handleAddButtonClick = () => {
    onInteraction();
    setShowModal(true);
  };

  const closeModal = () => {
    onInteractionEnd();
    setShowModal(false);
  };

  return (
    <>
      <div className="relative">
        <AddButton text="Add Exercise" onClick={handleAddButtonClick} />
      </div>
      {showModal && <AddExerciseModal closeModal={closeModal} />}
    </>
  );
};

export default AddExerciseButton;
