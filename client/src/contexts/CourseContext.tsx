"use client";
import {
  createContext,
  useContext,
  useState,
  PropsWithChildren,
  useEffect,
} from "react";
import { Course } from "@/schema/course.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";

// This context provides all relevant information about a course to the user
// as well as the ability to fetch the course data from the server.

type CourseContextType = {
  course: Course | null;
  loadingCourse: boolean;
  fetchCourse: (id: string) => Promise<void>;
};

const CourseContext = createContext<CourseContextType | null>(null);

type CourseContextProviderProps = {
  id: string;
  children: React.ReactNode;
};

export const CourseContextProvider: React.FC<CourseContextProviderProps> = ({
  id,
  children,
}) => {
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

  // Fetch course when provider mounts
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
