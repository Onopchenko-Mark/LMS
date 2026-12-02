"use client";
import { FC } from "react";

type ToggleProps = {
  on: boolean;
  onClick: () => void;
  id?: string;
  // Use when there is no visible <label htmlFor={id}>.
  label?: string;
};
const Toggle: FC<ToggleProps> = ({ on, onClick, id, label }) => {
  return (
    <button
      type="button"
      role="switch"
      id={id}
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={`flex h-8 aspect-video shrink-0 rounded-full p-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lms-purple-500 ${
        on ? "justify-end bg-lms-purple-500" : "justify-start bg-lms-black-100"
      }`}
    >
      <span aria-hidden="true" className="h-full aspect-square bg-white rounded-full" />
    </button>
  );
};

export default Toggle;
