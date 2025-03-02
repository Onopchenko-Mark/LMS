type Option = { value: string; label: string };

export const RoleOptions: Option[] = [
  { value: "student", label: "Student" },
  { value: "ta", label: "TA" },
  { value: "instructor", label: "Instructor" },
];

export const CourseOptions: Option[] = [
  { value: "Public", label: "Public" },
  { value: "Private", label: "Private" },
];
