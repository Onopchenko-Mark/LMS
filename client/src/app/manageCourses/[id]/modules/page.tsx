"use client";
import React from "react";
import AddModuleButton from "../components/AddModuleButton";
import Module from "../components/Module";
import { useCourseContext } from "@/contexts/CourseContext";

const CourseModules = () => {
  const { course } = useCourseContext();

  return (
    <>
      {/* Course Content */}
      {course?.modules.map((module, index) => (
        <Module key={index} index={index} module={module} />
      ))}

      <AddModuleButton />
    </>
  );
};

export default CourseModules;
