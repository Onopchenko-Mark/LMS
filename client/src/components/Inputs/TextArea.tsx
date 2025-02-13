import { FC, TextareaHTMLAttributes } from "react";

type TextAreaProps = {
  label: string;
  name: string;
  placeholder?: string;
  className?: string;
} & TextareaHTMLAttributes<HTMLTextAreaElement>;

const TextArea: FC<TextAreaProps> = ({
  label,
  name,
  placeholder = "",
  className = "",
  ...props
}) => {
  return (
    <div
      className={`h-fit w-full flex-col justify-start items-start gap-2 inline-flex ${className}`}
    >
      <label htmlFor={name} className="label-sm text-lms-black-600 font-medium">
        {label}
      </label>
      <textarea
        id={name}
        name={name}
        placeholder={placeholder}
        className="w-full px-4 py-4 bg-white rounded-lg border border-[#d8dadc] justify-start label items-center gap-2.5 inline-flex"
        {...props}
      />
    </div>
  );
};

export default TextArea;
