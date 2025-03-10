// type used for <select/> elements when specifying options
type OptionType = {
  value: string;
  label: string;
};

export const visibilityOptions: OptionType[] = [
  { value: "Public", label: "Public" },
  { value: "Private", label: "Private" },
];
