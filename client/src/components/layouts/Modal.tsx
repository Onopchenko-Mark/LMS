"use client";
import { createPortal } from "react-dom";
import IconButton from "../Buttons/IconButton";
import useBodyScrollLock from "@/hooks/useBodyScrollLock";

type ModalProps = {
  title: string;
  closeModal: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
};

// Modal wrapper to standardize the look and feel of modals. It is rendered at the end of
// <body> so no ancestor stacking context (a sticky nav, a fixed page overlay) can put page
// content or floating controls above the dialog, and it keeps the page behind from scrolling.
const Modal: React.FC<ModalProps> = ({
  title,
  closeModal,
  children,
  footer,
}) => {
  useBodyScrollLock();
  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 backdrop-blur-sm justify-center items-center gap-2.5 inline-flex z-[60] py-12 px-4"
      style={{
        background:
          "radial-gradient(105.86% 61.37% at 50% 50%, rgba(0, 0, 0, 0.60) 0%, rgba(58, 58, 58, 0.60) 100%)",
      }}
    >
      <div className="w-full max-w-xl px-6 sm:px-12 py-10 sm:py-12 max-h-[80vh] bg-white rounded-2xl flex-col justify-start items-center gap-8 sm:gap-12 inline-flex overflow-y-scroll overscroll-contain relative no-scrollbar">
        {/* CLOSES THE MODAL */}
        <IconButton
          onClick={closeModal}
          icon={"close"}
          className="absolute top-4 right-4"
        />
        {/* MODAL TITLE */}
        <h3 className="w-full text-center break-words">{title}</h3>

        {/* MODAL CONTENT */}
        <div className="flex flex-col w-full gap-4">{children}</div>

        {/* MODAL FOOTER (Only renders if provided) */}
        {/* This is a place to put action buttons, if needed */}
        {footer && (
          <div className="w-full flex justify-center gap-4 items-center">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};

export default Modal;
