"use client";

import { Course } from "@/schema/course.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { createContext, useContext, useEffect, useState } from "react";

type CourseContextType = {
  course: Course | null;
  loadingCourse: boolean;
  fetchCourse: (id: string) => Promise<void>;
};

type CourseContextProviderProps = {
  id: string;
  children: React.ReactNode;
};

const CourseContext = createContext<CourseContextType | null>(null);

export const CourseContextProvider = ({
  id,
  children,
}: CourseContextProviderProps) => {
  const [course, setCourse] = useState<Course | null>(null);
  const [loadingCourse, setLoadingCourse] = useState<boolean>(true);

  const fetchCourse = async (id: string) => {
    setLoadingCourse(true);
    try {
      const response = await api.get(`/courses/${id}`);
      setCourse(response.data);
    } catch (error) {
      handleAxiosError(error);
    }
    setLoadingCourse(false);
  };

  useEffect(() => {
    fetchCourse(id);
  }, [id]);

  return (
    <CourseContext.Provider value={{ course, loadingCourse, fetchCourse }}>
      {children}
    </CourseContext.Provider>
  );
};

export const useCourseContext = () => {
  const context = useContext(CourseContext);
  if (!context) {
    throw new Error(
      "useCourseContext must be used within a CourseContextProvider"
    );
  }
  return context;
};
