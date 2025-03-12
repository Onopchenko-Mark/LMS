import api from "@/utils/axiosInstance";
import handleAxiosError from "../utils/handleAxiosError";
import { useCallback, useEffect, useState } from "react";
import { Course } from "../schema/course.types";

type useLoadCoursesProps = {
  coursesType: "public" | "enrolled" | "managing";
};

const useLoadCourses = ({ coursesType }: useLoadCoursesProps) => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);

  const fetchCourses = useCallback(async () => {
    setLoadingCourses(true);
    try {
      const response = await api.get(`/courses/${coursesType}`);
      setCourses(response.data);
    } catch (error) {
      handleAxiosError(error);
    }
    setLoadingCourses(false);
  }, [coursesType]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  return { courses, loadingCourses, refetch: fetchCourses };
};

export default useLoadCourses;
