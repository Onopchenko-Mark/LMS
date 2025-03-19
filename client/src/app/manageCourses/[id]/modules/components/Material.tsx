import {
  Material as MaterialType,
  MaterialCategory,
} from "@/schema/material.types";
import {
  FileBox as FileIcon,
  CircleHelp as QuizIcon,
  // DiamondPlus as ExerciseIcon,
  ClipboardList as AssignmentIcon,
  X as CloseIcon,
} from "lucide-react";
import { SVGProps } from "react";

const iconMap: Record<MaterialCategory, React.FC<SVGProps<SVGSVGElement>>> = {
  file: FileIcon,
  quiz: QuizIcon,
  // exercise: ExerciseIcon,
  assignment: AssignmentIcon,
};

type MaterialProps = {
  material: MaterialType;
};

const Material: React.FC<MaterialProps> = ({ material }) => {
  let materialType: MaterialCategory;

  if ("materials" in material) materialType = "assignment";
  else if ("questions" in material) materialType = "quiz";
  else materialType = "file";

  const Icon = iconMap[materialType];

  // Map material type to icon
  return (
    <div className="flex gap-4 relative items-center px-3 py-2 rounded-md bg-white/10 outline outline-2 outline-white/50 cursor-pointer inset-shadow shadow-small hover-effect">
      <div className="absolute -top-2 -right-2 rounded-full w-4 h-4">
        <CloseIcon color="var(--red-600)" />
      </div>
      <Icon color="var(--purple-600)" />
      <div className="label-sm text-lms-purple-600">{material.title}</div>
    </div>
  );
};

export default Material;
