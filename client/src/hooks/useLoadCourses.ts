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

  // Sets state only once the request settles: the flags start out right, and refetch resets them
  const load = useCallback(
    () =>
      api
        .get<Course[]>(`/courses/${coursesType}`)
        .then(({ data }) => setCourses(data))
        .catch((error) => {
          handleAxiosError(error);
          // Signed out: the axios instance is already sending the user to log in.
          if (!error?.signedOut) setFailed(true);
        })
        .finally(() => setLoadingCourses(false)),
    [coursesType]
  );

  useEffect(() => {
    load();
  }, [load]);

  const refetch = useCallback(() => {
    setLoadingCourses(true);
    setFailed(false);
    return load();
  }, [load]);

  return { courses, loadingCourses, failed, refetch };
};

export default useLoadCourses;
