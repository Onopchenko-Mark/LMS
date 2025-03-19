"use client";

type ButtonProps = {
  className?: string;
  text: string;
  appearanceType: "normal" | "hollow";
  type?: "button" | "submit";
  disabled?: boolean; // To disable double clicking
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
};

const appearanceStyles: Record<ButtonProps["appearanceType"], string> = {
  normal: "px-8 border-none bg-lms-black-600 text-lms-white",
  hollow:
    "px-8 outline outline-lms-black-600 bg-transparent text-lms-black-600",
};

const Button = ({
  className = "",
  text,
  appearanceType = "normal",
  type = "button",
  onClick,
}: ButtonProps) => {
  return (
    <button
      type={type}
      className={`flex h-fit shadow-small w-fit py-3 rounded-lg items-center gap-3 label justify-center ${appearanceStyles[appearanceType]}
      ${className}`}
      onClick={onClick}
    >
      {text}
    </button>
  );
};

export default Button;
