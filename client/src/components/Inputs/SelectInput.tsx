import { FC } from "react";
import { SelectInputProps } from "./InputTypes";

const SelectInput: FC<SelectInputProps> = ({ name, options, ...props }) => {
  return (
    <select
      className="w-full px-4 py-4 bg-white rounded-lg border border-[#d8dadc] label disabled:opacity-60 disabled:cursor-not-allowed"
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
  );
};

export default SelectInput;
