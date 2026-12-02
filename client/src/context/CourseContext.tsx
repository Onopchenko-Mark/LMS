"use client";
import { createContext, useCallback, useContext, useState, useEffect, useRef } from "react";
import { Course, CourseRole } from "@/schema/course.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import Module from "@/schema/module.types";

// This context provides all relevant information about a course to the user
// as well as the ability to fetch the course data from the server.

type CourseContextType = {
  course: Course | null;
  role: CourseRole;
  setCourse: React.Dispatch<React.SetStateAction<Course | null>>;
  loadingCourse: boolean;
  fetchCourse: (id: string) => Promise<void>;
  currentModule: Module | null;
  setCurrentModule: React.Dispatch<React.SetStateAction<Module | null>>;
  loadingModules: boolean;
  updateCourseModule: (moduleId: string) => Promise<void>;
  deadlinesVersion: number; // bumped by refreshDeadlines after the student hands work in
  refreshDeadlines: () => void;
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
  const [loadingModules, setLoadingModules] = useState(true);
  const [currentModule, setCurrentModule] = useState<Module | null>(null);
  const [deadlinesVersion, setDeadlinesVersion] = useState(0);
  const refreshDeadlines = useCallback(() => setDeadlinesVersion((v) => v + 1), []);
  const loadedId = useRef<string | null>(null);

  const fetchModules = useCallback(async (courseId: string, silent = false) => {
    if (!silent) setLoadingModules(true);
    try {
      const response = await api.get(`/modules/${courseId}`);
      setCourse(
        (prevCourse) =>
          prevCourse && {
            ...prevCourse,
            modules: response.data,
          }
      );
    } catch (error) {
      handleAxiosError(error);
    }
    setLoadingModules(false);
  }, []);

  const fetchCourse = useCallback(
    async (id: string) => {
      // A refresh of the loaded course (after an edit) updates it in place; only a first load
      // shows the spinners, so the page and its unsaved state stay mounted.
      const refresh = loadedId.current === id;
      if (!refresh) setLoadingCourse(true);
      try {
        const response = await api.get(`/courses/${id}`);
        // GET /courses/:id populates modules only one level deep, so a refresh keeps the
        // loaded modules until fetchModules replaces them.
        setCourse((prev) => (refresh && prev ? { ...response.data, modules: prev.modules } : response.data));
        loadedId.current = response.data._id;
        // A non-member gets only a summary of an open course; its modules would be a 403
        if (response.data.role) fetchModules(response.data._id, refresh);
        else setLoadingModules(false);
      } catch (error) {
        handleAxiosError(error);
      }
      setLoadingCourse(false);
    },
    [fetchModules]
  );

  const updateCourseModule = async (moduleId: string) => {
    if (!course) return;
    try {
      const response = await api.get(`/modules/${course._id}/${moduleId}`);
      setCourse(
        (prevCourse) =>
          prevCourse && {
            ...prevCourse,
            modules: prevCourse.modules.map((module) =>
              module._id === moduleId ? response.data : module
            ),
          }
      );
    } catch (error) {
      handleAxiosError(error);
    }
  };

  // Fetch course when provider mounts
  useEffect(() => {
    fetchCourse(id);
  }, [fetchCourse, id]);

  return (
    <CourseContext.Provider
      value={{
        course,
        role: course?.role ?? null,
        setCourse,
        loadingCourse,
        fetchCourse,
        currentModule,
        setCurrentModule,
        loadingModules,
        updateCourseModule,
        deadlinesVersion,
        refreshDeadlines,
      }}
    >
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
