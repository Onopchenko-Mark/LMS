"use client";

type ButtonAppearance = "normal" | "hollow";

type ButtonProps = {
  className?: string;
  text: string;
  appearance?: ButtonAppearance;
  type?: "button" | "submit";
  disabled?: boolean; // To disable double clicking
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
};

const appearanceStyles: Record<ButtonAppearance, string> = {
  normal: "px-8 border-none bg-lms-black-600 text-lms-white",
  hollow:
    "px-8 outline outline-lms-black-600 bg-transparent text-lms-black-600",
};

const Button = ({
  className = "",
  text,
  appearance: appearanceType = "normal",
  type = "button",
  disabled,
  onClick,
}: ButtonProps) => {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`flex h-fit shadow-small w-fit py-3 rounded-lg items-center gap-3 label justify-center button-hover-effect disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:brightness-100 ${appearanceStyles[appearanceType]}
      ${className}`}
      onClick={onClick}
    >
      {text}
    </button>
  );
};

export default Button;
