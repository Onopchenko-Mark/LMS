import IconButton from "../Buttons/IconButton";

type ModalProps = {
  title: string;
  setIsModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  children: React.ReactNode;
  footer?: React.ReactNode;
};

// Modal wrapper to standardize the look and feel of modals
const Modal: React.FC<ModalProps> = ({
  title,
  setIsModalOpen,
  children,
  footer,
}) => {
  return (
    <div
      className="fixed inset-0 backdrop-blur-sm justify-center items-center gap-2.5 inline-flex z-50 py-12"
      style={{
        background:
          "radial-gradient(105.86% 61.37% at 50% 50%, rgba(0, 0, 0, 0.60) 0%, rgba(58, 58, 58, 0.60) 100%)",
      }}
    >
      <div className="px-24 w-[35vw] max-h-[80vh] py-12 bg-white rounded-2xl flex-col justify-start items-center gap-12 inline-flex overflow-y-scroll relative no-scrollbar">
        {/* CLOSES THE MODAL */}
        <IconButton
          onClick={() => setIsModalOpen(false)}
          icon={"close"}
          className="absolute top-4 right-4"
        />
        {/* MODAL TITLE */}
        <h3 className="w-full text-center">{title}</h3>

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
    </div>
  );
};

export default Modal;
