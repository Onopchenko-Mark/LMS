"use client";
import React from "react";
import AddModuleButton from "./components/AddModuleButton";
import Module from "./components/Module";
import { useCourseContext } from "@/app/manageCourses/CourseContext";

const CourseModules = () => {
  const { course } = useCourseContext();

  return (
    <>
      {/* Course Content */}
      {course?.modules.map((module, index) => (
        <Module key={index} index={index + 1} module={module} />
      ))}

      <AddModuleButton />
    </>
  );
};

export default CourseModules;
