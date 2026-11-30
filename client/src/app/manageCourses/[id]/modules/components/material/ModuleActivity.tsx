import Activity, { ACTIVITY_PATHS } from "@/schema/activity.types";
import Module from "@/schema/module.types";
import ModuleMaterial from "./ModuleMaterial";
import { useRouter } from "next/navigation";
import { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { useCourseContext } from "@/context/CourseContext";
import handleAxiosError from "@/utils/handleAxiosError";
import { deleteActivityFromModule } from "../../../../services/moduleService";
import toast from "react-hot-toast";
import getActivityIcon from "@/utils/getActivityIcon";

type ModuleActivityProps = {
  activity: Activity;
  module: Module;
};

const ModuleActivity = ({ activity, module }: ModuleActivityProps) => {
  const { course, role, updateCourseModule } = useCourseContext();
  const router = useRouter();

  if (!course || !activity.content) return null;

  return (
    <ModuleMaterial
      title={activity.content.title}
      Icon={getActivityIcon(activity)}
      handleClick={() => handleClick(activity, course._id, router)}
      handleDelete={
        role === "instructor"
          ? () => handleDelete(course._id, activity, module, updateCourseModule)
          : undefined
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
  router.push(`/manageCourses/${courseId}/${ACTIVITY_PATHS[activity.type]}/${activity.content._id}`);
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
