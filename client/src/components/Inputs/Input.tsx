"use client";
import { FC } from "react";
import InputWrapper from "./InputWrapper";
import { TextInputProps } from "./types";

const Input: FC<TextInputProps> = ({
  name,
  required,
  label,
  extendedLabel,
  description,
  ...props
}) => {
  return (
    <InputWrapper
      label={label}
      name={name}
      required={required}
      extendedLabel={extendedLabel}
      description={description}
    >
      <input
        id={name}
        name={name}
        className="w-full px-4 py-4 bg-white rounded-lg border border-[#d8dadc] label"
        required={required}
        {...props}
      />
    </InputWrapper>
  );
};

export default Input;
