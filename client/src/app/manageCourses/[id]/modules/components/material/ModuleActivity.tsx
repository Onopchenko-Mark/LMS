import Activity, { ACTIVITY_PATHS, ActivityCategory } from "@/schema/activity.types";
import Module from "@/schema/module.types";
import ModuleMaterial from "./ModuleMaterial";
import { useRouter } from "next/navigation";
import { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { useCourseContext } from "@/context/CourseContext";
import handleAxiosError from "@/utils/handleAxiosError";
import { deleteActivityFromModule } from "../../../../services/moduleService";
import toast from "react-hot-toast";
import getActivityIcon from "@/utils/getActivityIcon";
import { useState } from "react";
import ConfirmDeleteModal from "@/components/layouts/ConfirmDeleteModal";

type ModuleActivityProps = {
  activity: Activity;
  module: Module;
};

const ModuleActivity = ({ activity, module }: ModuleActivityProps) => {
  const { course, role, updateCourseModule } = useCourseContext();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);

  if (!course || !activity.content) return null;
  const noun = activity.type === "Assignment" ? "Activity" : activity.type;

  return (
    <>
      {confirming && (
        <ConfirmDeleteModal
          title={`Delete ${noun}?`}
          confirmText={`Delete ${noun}`}
          onConfirm={() => handleDelete(course._id, activity, module, updateCourseModule)}
          closeModal={() => setConfirming(false)}
        >
          Are you sure you want to delete the {noun.toLowerCase()}{" "}
          <span className="label-bold">{activity.content.title}</span>?{DELETE_NOTES[activity.type]}
        </ConfirmDeleteModal>
      )}
      <ModuleMaterial
        title={activity.content.title}
        Icon={getActivityIcon(activity)}
        handleClick={() => handleClick(activity, course._id, router)}
        handleDelete={role === "instructor" ? () => setConfirming(true) : undefined}
      />
    </>
  );
};

// Quizzes and exercises are deleted from the whole course, not just from the module.
const DELETE_NOTES: Partial<Record<ActivityCategory, string>> = {
  Quiz: " This deletes the quiz from the course, not just from this module, together with every student's attempt and score; its results are removed from the gradebook.",
  Exercise: " This deletes the exercise from the course, not just from this module.",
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
    toast.success(`${activity.type} "${activity.content.title}" deleted`);
    await updateCourseModule(module._id);
  } catch (error) {
    handleAxiosError(error);
  }
};
