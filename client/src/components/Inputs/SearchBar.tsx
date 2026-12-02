"use client";

import Button from "../Buttons/Button";

type SearchBarProps = {
  placeholder: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onClick: () => void;
  value: string;
};

// Renders its own form (Enter searches), so do not place it inside another form
const SearchBar = ({
  placeholder,
  onChange,
  onClick,
  value,
}: SearchBarProps) => {
  // the -5 is to adjust the spacing of the input field
  const placeholderLength = placeholder.length - 5;
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onClick();
      }}
      className="max-w-full h-fit pl-4 pr-1 py-1 bg-white/10 rounded-lg shadow-medium border-2 border-white/50 items-center gap-4 inline-flex focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-lms-purple-500"
    >
      <input
        className="min-w-0 label text-lms-black-600 py-3 outline-none border-none bg-transparent focus:outline-none focus:border-none focus:bg-transparent"
        style={{ width: `${placeholderLength}ch` }}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        enterKeyHint="search"
      />
      <Button className="ml-auto" text="Search" appearance="normal" type="submit" />
    </form>
  );
};

export default SearchBar;
