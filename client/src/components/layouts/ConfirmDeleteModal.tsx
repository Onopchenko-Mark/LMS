"use client";
import { useState } from "react";
import Modal from "./Modal";
import Button from "../Buttons/Button";

type ConfirmDeleteModalProps = {
  title: string; // "Delete Quiz?"
  confirmText: string; // "Delete Quiz"
  children: React.ReactNode; // the question naming the item
  onConfirm: () => Promise<void>; // reports its own errors
  closeModal: () => void;
};

// Asks before a delete that cannot be undone; the buttons stay disabled while it runs.
const ConfirmDeleteModal = ({ title, confirmText, children, onConfirm, closeModal }: ConfirmDeleteModalProps) => {
  const [pending, setPending] = useState(false);
  const confirm = async () => {
    setPending(true);
    try {
      await onConfirm();
    } finally {
      setPending(false);
      closeModal();
    }
  };
  return (
    <Modal
      title={title}
      closeModal={() => !pending && closeModal()}
      footer={
        <>
          <Button text="Cancel" appearance="hollow" disabled={pending} onClick={closeModal} />
          <Button text={confirmText} disabled={pending} onClick={confirm} />
        </>
      }
    >
      <div className="label text-center">
        {children}
        <br />
        This action cannot be undone!
      </div>
    </Modal>
  );
};

export default ConfirmDeleteModal;
