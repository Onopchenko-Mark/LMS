import { FC } from "react";
import { TextInputProps } from "./types";
import InputWrapper from "./InputWrapper";

const PasswordInput: FC<TextInputProps> = ({
  name = "password",
  label = "Password",
  extendedLabel,
  description,
  className = "",
  ...props
}) => {
  return (
    <InputWrapper
      label={label}
      name={name}
      required
      extendedLabel={extendedLabel}
      description={description}
    >
      <input
        id={name}
        name={name}
        required
        className="w-full px-4 py-4 bg-white rounded-lg border border-[#d8dadc] justify-start label items-center gap-2.5 inline-flex "
        placeholder="**************"
        type="password"
        {...props}
      />
    </InputWrapper>
  );
};

export default PasswordInput;
