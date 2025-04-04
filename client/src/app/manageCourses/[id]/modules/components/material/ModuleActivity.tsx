import Activity from "@/schema/activity.types";
import Module from "@/schema/module.types";
import ModuleMaterial from "./ModuleMaterial";
import {
  FileQuestion as QuizIcon,
  FlaskConical as ExerciseIcon,
  ClipboardList as AssignmentIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { useCourseContext } from "@/app/manageCourses/CourseContext";
import handleAxiosError from "@/utils/handleAxiosError";
import { deleteActivityFromModule } from "../../../../services/moduleService";
import toast from "react-hot-toast";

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
  const { course, updateCourseModule } = useCourseContext();
  const router = useRouter();

  if (!course || !activity.content) return null;

  return (
    <ModuleMaterial
      title={activity.content.title}
      Icon={ActivityToIconMap[activity.type]}
      handleClick={() => handleClick(activity, course._id, router)}
      handleDelete={() =>
        handleDelete(course._id, activity, module, updateCourseModule)
      }
    />
  );
};

export default ModuleActivity;

// Takes the instructor to the edit page of the activity
const handleClick = (
  activity: Activity,
  courseId: string,
  router: AppRouterInstance
) => {
  router.push(
    `/manageCourses/${courseId}/${activity.type.toLowerCase()}s/${
      activity.content._id
    }`
  );
};

const handleDelete = async (
  courseId: string,
  activity: Activity,
  module: Module,
  updateCourseModule: (moduleId: string) => Promise<void>
) => {
  try {
    await deleteActivityFromModule(courseId, activity);
    toast.success(
      `Activity "${activity.content.title}" deleted successfully from ${module.title}`
    );
    await updateCourseModule(module._id);
  } catch (error) {
    handleAxiosError(error);
  }
};
