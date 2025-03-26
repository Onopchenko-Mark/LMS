"use client";

import { FC } from "react";
import { TextInputProps } from "./InputTypes";

const TextInput: FC<TextInputProps> = ({ name, className, ...props }) => {
  return (
    <input
      id={name}
      name={name}
      className={
        className
          ? className
          : "w-full px-4 py-4 bg-white rounded-lg border border-[#d8dadc] label"
      }
      {...props}
    />
  );
};

export default TextInput;
