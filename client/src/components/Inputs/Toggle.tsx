"use client";
import { FC } from "react";

type ToggleProps = {
  on: boolean;
  onClick: () => void;
};
const Toggle: FC<ToggleProps> = ({ on, onClick }) => {
  return (
    <div
      className={`flex h-8 aspect-video rounded-full p-1 ${
        on ? "justify-end bg-lms-purple-500" : "justify-start bg-lms-black-100"
      }`}
      onClick={onClick}
    >
      <div className="h-full aspect-square bg-white rounded-full" />
    </div>
  );
};

export default Toggle;
