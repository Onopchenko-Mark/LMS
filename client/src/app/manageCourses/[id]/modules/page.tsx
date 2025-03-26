"use client";
import React, { useEffect, useState } from "react";
import AddModuleButton from "./components/module/AddModuleButton";
import CourseModule from "./components/module/CourseModule";
import { useCourseContext } from "@/app/manageCourses/CourseContext";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";

const CourseModules = () => {
  const { course } = useCourseContext();
  const [modules, setModules] = useState([]);
  const [loadingModules, setLoadingModules] = useState(true);

  useEffect(() => {
    const fetchModules = async () => {
      setLoadingModules(true);
      try {
        const response = await api.get(`/modules/${course?._id}`);
        console.log(response.data);
        setModules(response.data);
      } catch (error) {
        handleAxiosError(error);
      }
      setLoadingModules(false);
    };

    if (course) fetchModules();
  }, [course]);

  if (loadingModules)
    return (
      <LoadingSpinner
        text={"Loading modules..."}
        className="w-full flex items-center justify-center flex-col gap-4 py-8"
      />
    );
  return (
    <>
      {/* Course Content */}
      {modules.map((module, index) => (
        <CourseModule key={index} index={index + 1} module={module} />
      ))}

      <AddModuleButton />
    </>
  );
};

export default CourseModules;
