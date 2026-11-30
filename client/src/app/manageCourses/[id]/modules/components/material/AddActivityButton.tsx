"use client";
import { useState } from "react";
import AddButton from "./AddButton";

type AddActivityButtonProps = {
  text: string;
  Modal: React.FC<{ closeModal: () => void }>;
  onInteraction: () => void;
  onInteractionEnd: () => void;
};

// "Add Exercise", "Add Quiz": opens the activity's modal for the module being interacted with.
const AddActivityButton = ({ text, Modal, onInteraction, onInteractionEnd }: AddActivityButtonProps) => {
  const [showModal, setShowModal] = useState(false);

  const open = () => {
    onInteraction();
    setShowModal(true);
  };

  const closeModal = () => {
    onInteractionEnd();
    setShowModal(false);
  };

  return (
    <>
      <AddButton text={text} onClick={open} />
      {showModal && <Modal closeModal={closeModal} />}
    </>
  );
};

export default AddActivityButton;
