"use client";
import { useState } from "react";
import AddModuleButton from "./components/module/AddModuleButton";
import CourseModule from "./components/module/CourseModule";
import { useCourseContext } from "@/context/CourseContext";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import moveItem from "@/utils/moveItem";
import EmptyState from "@/components/EmptyState";

const CourseModules = () => {
  const { course, setCourse, role, loadingModules } = useCourseContext();
  const [saving, setSaving] = useState(false);

  if (loadingModules)
    return (
      <LoadingSpinner
        text={"Loading modules..."}
        className="w-full flex items-center justify-center flex-col gap-4 py-8"
      />
    );

  // Instructor only: shows the new order at once and puts the old one back if the save fails.
  const move = async (index: number, step: -1 | 1) => {
    if (!course) return;
    const previous = course.modules;
    const modules = moveItem(previous, index, step);
    setSaving(true);
    setCourse((prev) => prev && { ...prev, modules });
    try {
      await api.patch(`/modules/${course._id}/order`, { moduleIds: modules.map((module) => module._id) });
    } catch (error) {
      setCourse((prev) => prev && { ...prev, modules: previous });
      handleAxiosError(error);
    }
    setSaving(false);
  };
  const last = (course?.modules.length ?? 0) - 1;

  return (
    <div className="flex w-full flex-col gap-4 items-start">
      {role === "instructor" && <AddModuleButton />}
      {/* Course Content */}
      {course?.modules.map((module, index) => (
        <CourseModule
          key={module._id}
          index={index + 1}
          module={module}
          moveUp={index > 0 && !saving ? () => move(index, -1) : undefined}
          moveDown={index < last && !saving ? () => move(index, 1) : undefined}
        />
      ))}
      {course && !course.modules.length && (
        <EmptyState
          art="eggs"
          title="No modules yet"
          text={
            role === "instructor"
              ? "Modules group the course by week or topic. Select New Module, then add its files, quizzes and exercises."
              : "The instructor has not added any modules to this course."
          }
        />
      )}
    </div>
  );
};

export default CourseModules;
