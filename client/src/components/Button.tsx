"use client";
import { ArrowUpRight } from "lucide-react";

type ButtonProps = {
  buttonStyles?: string;
  textStyles?: string;
  text: string;
  appearanceType: "normal" | "hollow" | "link";
  type?: "button" | "submit";
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
};

const sharedStyles =
  "flex h-fit shadow-small w-fit py-3 rounded-lg items-center gap-3";

const appearanceStyles: Record<ButtonProps["appearanceType"], string> = {
  normal: "px-8 border-none bg-lms-black-600",
  hollow: "px-8 outline outline-lms-black-600 bg-transparent",
  link: "pl-8 pr-4 border-none bg-lms-black-600",
};

const Button = ({
  buttonStyles = "",
  textStyles = "",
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
