"use client";
import AddModuleButton from "./components/module/AddModuleButton";
import CourseModule from "./components/module/CourseModule";
import { useCourseContext } from "@/app/manageCourses/CourseContext";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";

const CourseModules = () => {
  const { course, loadingModules } = useCourseContext();

  if (loadingModules)
    return (
      <LoadingSpinner
        text={"Loading modules..."}
        className="w-full flex items-center justify-center flex-col gap-4 py-8"
      />
    );

  console.log(course?.modules);
  return (
    <>
      {/* Course Content */}
      {course?.modules.map((module, index) => (
        <CourseModule key={index} index={index + 1} module={module} />
      ))}

      <AddModuleButton />
    </>
  );
};

export default CourseModules;
