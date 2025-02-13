type SelectProps = {
  label: string;
  id: string;
  name: string;
  options: { value: string; label: string }[];
};

const Select = ({ label, id, name, options }: SelectProps) => {
  return (
    <div className="flex flex-col gap-1 w-full">
      <label
        className="label-sm text-lms-black-600 font-semibold"
        htmlFor="userRole"
      >
        {label}
      </label>
      <select
        className="w-full px-4 py-4 bg-white rounded-lg border border-[#d8dadc] label"
        id={id}
        name={name}
      >
        {options.map((option, index) => (
          <option value={option.value} key={index}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
};

export default Select;
