"use client";
import AddModuleButton from "./components/module/AddModuleButton";
import CourseModule from "./components/module/CourseModule";
import { useCourseContext } from "@/context/CourseContext";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";

const CourseModules = () => {
  const { course, role, loadingModules } = useCourseContext();

  if (loadingModules)
    return (
      <LoadingSpinner
        text={"Loading modules..."}
        className="w-full flex items-center justify-center flex-col gap-4 py-8"
      />
    );

  return (
    <div className="flex w-full flex-col gap-4 items-start">
      {role === "instructor" && <AddModuleButton />}
      {/* Course Content */}
      {course?.modules.map((module, index) => (
        <CourseModule key={index} index={index + 1} module={module} />
      ))}
    </div>
  );
};

export default CourseModules;
