import { FC } from "react";
import InputWrapper from "./InputWrapper";
import { SelectInputProps } from "./types";

const Select: FC<SelectInputProps> = ({
  label,
  name,
  required,
  extendedLabel,
  description,
  options,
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
      <select
        className="w-full px-4 py-4 bg-white rounded-lg border border-[#d8dadc] label"
        id={name}
        name={name}
        {...props}
      >
        {options.map((option, index) => (
          <option value={option.value} key={index}>
            {option.label}
          </option>
        ))}
      </select>
    </InputWrapper>
  );
};

export default Select;
