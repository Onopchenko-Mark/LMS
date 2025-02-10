"use client";
import { ArrowUpRight } from "lucide-react";

type ButtonProps = {
  buttonStyles?: string;
  textStyles?: string;
  text: string;
  appearanceType: "normal" | "hollow" | "link";
  type?: "button" | "submit";
  onClick?:
    | (() => void)
    | ((event: React.MouseEvent<HTMLButtonElement>) => void);
};

const sharedStyles =
  "flex h-fit w-fit py-3 rounded-lg shadow-sm items-center gap-3";

const appearanceStyles: Record<ButtonProps["appearanceType"], string> = {
  normal:
    "px-8 inset-shadow-[0px_0px_8px_0px_rgba(104,112,192,0.20)] border-none bg-lms-black-600",
  hollow: "px-8 outline outline-lms-black-600 bg-transparent",
  link: "pl-8 pr-4 inset-shadow-[0px_0px_8px_0px_rgba(104,112,192,0.20)] border-none bg-lms-black-600",
};

const Button = ({
  buttonStyles,
  textStyles,
  text,
  appearanceType = "normal",
  type = "button",
  onClick,
}: ButtonProps) => {
  return (
    <button
      type={type}
      className={`${sharedStyles} ${appearanceStyles[appearanceType]} ${buttonStyles}`}
      onClick={onClick}
    >
      <div
        className={`label ${
          appearanceType === "hollow" ? "text-lms-black-600" : "text-lms-white"
        } ${textStyles}`}
      >
        {text}
      </div>
      {appearanceType === "link" && <ArrowUpRight color="white" />}
    </button>
  );
};

export default Button;
