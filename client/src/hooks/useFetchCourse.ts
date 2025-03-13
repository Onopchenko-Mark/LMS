import { Course } from "@/schema/course.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { useEffect, useState } from "react";

const useFetchCourse = (id: string) => {
  const [course, setCourse] = useState<Course | null>(null);

  useEffect(() => {
    const fetchCourse = async () => {
      try {
        const response = await api.get(`/courses/${id}`);
        setCourse(response.data);
      } catch (error) {
        handleAxiosError(error);
      }
    };
    fetchCourse();
  });

  return course;
};

export default useFetchCourse;
