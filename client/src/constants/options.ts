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

// constants/options.js or EditInfoPage.tsx (Corrected)
export const visibilityOptions = [
  { value: "Public", label: "Public" }, // Capitalized "Public"
  { value: "Private", label: "Private" }, // Capitalized "Private"
  { value: "Draft", label: "Draft" },   // Capitalized "Draft"
  { value: "Archived", label: "Archived" }, // Capitalized "Archived"
];
