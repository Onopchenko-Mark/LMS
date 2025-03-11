import api from "@/utils/axiosInstance";
import handleAxiosError from "../utils/handleAxiosError";
import { useEffect, useState } from "react";
import { Course } from "../schema/course.types";

type useLoadCoursesProps = {
  coursesType: "public" | "enrolled" | "managing";
};

const useLoadCourses = ({ coursesType }: useLoadCoursesProps) => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);

  useEffect(() => {
    const fetchCourses = async () => {
      setLoadingCourses(true);
      try {
        const response = await api.get(`/courses/${coursesType}`);
        console.log(response.data);
        setCourses(response.data);
      } catch (error) {
        handleAxiosError(error);
      }
      setLoadingCourses(false);
    };
    fetchCourses();
  }, [coursesType]);

  return { courses, loadingCourses };
};

export default useLoadCourses;
