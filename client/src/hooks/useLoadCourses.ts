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
  // Set after a failed load, so callers show an error instead of an empty list
  const [failed, setFailed] = useState(false);

  const fetchCourses = useCallback(async () => {
    setLoadingCourses(true);
    setFailed(false);
    try {
      const response = await api.get(`/courses/${coursesType}`);
      setCourses(response.data);
    } catch (error) {
      handleAxiosError(error);
      // Signed out: the axios instance is already sending the user to log in.
      if (!(error as { signedOut?: boolean })?.signedOut) setFailed(true);
    }
    setLoadingCourses(false);
  }, [coursesType]);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  return { courses, loadingCourses, failed, refetch: fetchCourses };
};

export default useLoadCourses;
