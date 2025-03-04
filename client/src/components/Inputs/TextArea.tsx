import { FC, TextareaHTMLAttributes } from "react";
import { TextAreaProps } from "./types";

const TextArea: FC<TextAreaProps> = ({ name, ...props }) => {
  return (
    <textarea
      id={name}
      name={name}
      className="w-full px-4 py-4 bg-white rounded-lg border border-[#d8dadc] justify-start label items-center gap-2.5 inline-flex"
      {...props}
    />
  );
};

export default TextArea;
