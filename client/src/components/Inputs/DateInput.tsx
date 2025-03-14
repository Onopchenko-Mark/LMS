"use client";
import { FC } from "react";
import { TextInputProps } from "./InputTypes";

const DateInput: FC<TextInputProps> = ({ name, ...props }) => {
  return (
    <input
      id={name}
      name={name}
      type="date"
      className="w-full px-4 py-4 bg-white rounded-lg border border-[#d8dadc] label"
      {...props}
    />
  );
};

export default DateInput;
