"use client";
import { FC } from "react";
import InputWrapper from "./InputWrapper";
import { TextInputProps } from "./types";

const TextInput: FC<TextInputProps> = ({ name, ...props }) => {
  return (
    <input
      id={name}
      name={name}
      className="w-full px-4 py-4 bg-white rounded-lg border border-[#d8dadc] label"
      {...props}
    />
  );
};

export default TextInput;
