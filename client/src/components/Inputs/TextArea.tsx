import { FC, TextareaHTMLAttributes } from "react";
import { TextInputProps } from "./types";
import InputWrapper from "./InputWrapper";

type TextAreaProps = {
  label: string;
  name: string;
  required?: boolean;
  extendedLabel?: string;
  description?: string;
} & TextareaHTMLAttributes<HTMLTextAreaElement>;

const TextArea: FC<TextAreaProps> = ({
  label,
  name,
  required,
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
      <textarea
        id={name}
        name={name}
        className="w-full px-4 py-4 bg-white rounded-lg border border-[#d8dadc] justify-start label items-center gap-2.5 inline-flex"
        required={required}
        {...props}
      />
    </InputWrapper>
  );
};

export default TextArea;
