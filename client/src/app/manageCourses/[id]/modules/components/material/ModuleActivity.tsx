// import { ActivityCategory } from "@/schema/activity.types";
// import {
//   FileBox as FileIcon,
//   CircleHelp as QuizIcon,
//   // DiamondPlus as ExerciseIcon,
//   ClipboardList as AssignmentIcon,
//   // X as CloseIcon,
// } from "lucide-react";
// import { SVGProps } from "react";

// const iconMap: Record<
//   ActivityCategory | "File",
//   React.FC<SVGProps<SVGSVGElement>>
// > = {
//   Quiz: QuizIcon,
//   // Exercise: ExerciseIcon,
//   Assignment: AssignmentIcon,
//   File: FileIcon,
// };

// const ModuleActivity = () => {
//   let materialType: ActivityCategory | "File";

//   if ("attachments" in material) materialType = "Assignment";
//   else if ("questions" in material) materialType = "Quiz";
//   else materialType = "File";

//   const Icon = iconMap[materialType];

//   return <div>ModuleActivity</div>;
// };

// export default ModuleActivity;
