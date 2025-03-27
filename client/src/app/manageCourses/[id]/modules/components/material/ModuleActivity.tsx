import Activity from "@/schema/activity.types";
import Module from "@/schema/module.types";
import ModuleMaterial from "./ModuleMaterial";
import {
  FileQuestion as QuizIcon,
  FlaskConical as ExerciseIcon,
  ClipboardList as AssignmentIcon,
} from "lucide-react";

const ActivityToIconMap: Record<
  Activity["type"],
  React.FC<React.SVGProps<SVGSVGElement>>
> = {
  Exercise: ExerciseIcon,
  Quiz: QuizIcon,
  Assignment: AssignmentIcon,
};

type ModuleActivityProps = {
  activity: Activity;
  module: Module;
};

const ModuleActivity = ({ activity, module }: ModuleActivityProps) => {
  // TODO: handle activity click + delete
  return (
    <ModuleMaterial
      title={activity.title}
      Icon={ActivityToIconMap[activity.type]}
      handleClick={() => {}}
      handleDelete={() => {}}
    />
  );
};

export default ModuleActivity;
