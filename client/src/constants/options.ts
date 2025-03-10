// type used for <select/> elements when specifying options
type OptionType = { value: string; label: string };

export const difficultyOptions: OptionType[] = [
  {
    label: "",
    value: "",
  },
  {
    label: "Beginner",
    value: "Beginner",
  },
  {
    label: "Intermediate",
    value: "Intermediate",
  },
  {
    label: "Advanced",
    value: "Advanced",
  },
];

export const visibilityOptions: OptionType[] = [
  { value: "Public", label: "Public" },
  { value: "Private", label: "Private" },
];
