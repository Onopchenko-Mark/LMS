import { FC } from "react";

type PasswordInputProps = {
  // value: string;
  // onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  value?: string; // Allow external control
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void; // Handle input changes
  name?: string;
  label?: string;
  className?: string;
};

const PasswordInput: FC<PasswordInputProps> = ({
  // value,
  // onChange,
  value = "", // Default empty string
  onChange,
  name = "password",
  label = "Password",
  className = "",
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
        required
        className="w-full px-4 py-4 bg-white rounded-lg border border-[#d8dadc] justify-start label items-center gap-2.5 inline-flex "
        placeholder="**************"
        type="password"
      />
    </div>
  );
};

export default PasswordInput;
