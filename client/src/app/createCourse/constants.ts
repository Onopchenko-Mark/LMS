// type used for <select/> elements when specifying options
type OptionType = {
  value: string;
  label: string;
};

export const visibilityOptions: OptionType[] = [
  {
    label: "Public",
    value: "public",
  },
  {
    label: "Private",
    value: "private",
  },
];

export const difficultyOptions: OptionType[] = [
  {
    label: "",
    value: "",
  },
  {
    label: "Beginner",
    value: "beginner",
  },
  {
    label: "Intermediate",
    value: "intermediate",
  },
  {
    label: "Advanced",
    value: "advanced",
  },
];
