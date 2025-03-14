import { FC } from "react";
import { TextInputProps } from "./InputTypes";

const PasswordInput: FC<TextInputProps> = ({ name = "password", ...props }) => {
  return (
    <input
      id={name}
      name={name}
      required
      className="w-full px-4 py-4 bg-white rounded-lg border border-[#d8dadc] justify-start label items-center gap-2.5 inline-flex "
      placeholder="**************"
      type="password"
      {...props}
    />
  );
};

export default PasswordInput;
