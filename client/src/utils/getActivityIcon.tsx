import Activity from "@/schema/activity.types";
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

export default function getActivityIcon(
  activity: Activity
): React.FC<React.SVGProps<SVGSVGElement>> {
  return ActivityToIconMap[activity.type];
}
