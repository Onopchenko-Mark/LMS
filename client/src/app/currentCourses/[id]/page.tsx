"use client";
import { Course } from "@/schema/course.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { use, useEffect, useState } from "react";

type CourseStudentViewPageProps = {
  params: Promise<{ id: string }>;
};

// This is where the user is redirected to after creating a course
const CourseStudentViewPage = ({ params }: CourseStudentViewPageProps) => {
  const [course, setCourse] = useState<Course | null>(null);

  // Retrieve the course id from the URL
  const { id } = use(params);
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
  }, [id]);

  return (
    <main className="p-page flex flex-col gap-8">
      <h2>{course?.title}</h2>
    </main>
  );
};

export default CourseStudentViewPage;
