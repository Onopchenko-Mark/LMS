import { Course } from "@/schema/course";
import api from "@/utils/axiosInstance";
import { AxiosError } from "axios";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

export const useFetchManagingCourses = () => {
  const [managingCourses, setManagingCourses] = useState<Course[]>([]);

  useEffect(() => {
    const getManagingCourses = async () => {
      try {
        const response = await api.get("/courses/managing");
        setManagingCourses(response.data ? response.data : []);
      } catch (error) {
        const errorMessage =
          error instanceof AxiosError
            ? error.response?.data?.message || error.message
            : "An unexpected error occurred.";
        toast.error(errorMessage);
      }
    };

    getManagingCourses();
  }, []);

  return managingCourses;
};
