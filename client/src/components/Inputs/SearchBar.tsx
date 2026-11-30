"use client";

import Button from "../Buttons/Button";

type SearchBarProps = {
  placeholder: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onClick: () => void;
  value: string;
};

const SearchBar = ({
  placeholder,
  onChange,
  onClick,
  value,
}: SearchBarProps) => {
  // the -5 is to adjust the spacing of the input field
  const placeholderLength = placeholder.length - 5;
  return (
    <div className="max-w-full h-fit pl-4 pr-1 py-1 bg-white/10 rounded-lg shadow-medium border-2 border-white/50 items-center gap-4 inline-flex ">
      <input
        className="min-w-0 label-reg text-lms-black-600 py-3 outline-none border-none bg-transparent focus:outline-none focus:border-none focus:bg-transparent"
        style={{ width: `${placeholderLength}ch` }}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
      />
      <Button
        className="ml-auto"
        text={"Search"}
        appearance={"normal"}
        onClick={onClick}
      />
    </div>
  );
};

export default SearchBar;
