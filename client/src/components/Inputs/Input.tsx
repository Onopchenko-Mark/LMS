import { FC, InputHTMLAttributes } from "react";

type InputProps = {
  // value: string;
  // onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  label: string;
  name: string;
  placeholder?: string;
  type?: string;
  className?: string;
} & InputHTMLAttributes<HTMLInputElement>;

const Input: FC<InputProps> = ({
  // value,
  // onChange,
  name,
  label,
  placeholder = "",
  type = "text",
  className = "",
  ...props
}) => {
  return (
    <div
      className={`h-fit w-full flex-col justify-start items-start gap-2 inline-flex ${className}`}
    >
      <label
        htmlFor={name}
        className="label-sm text-lms-black-600 font-semibold"
      >
        {label}
      </label>
      <input
        id={name}
        name={name}
        placeholder={placeholder}
        className="w-full px-4 py-4 bg-white rounded-lg border border-[#d8dadc] label "
        type={type}
        {...props}
      />
    </div>
  );
};

export default Input;
