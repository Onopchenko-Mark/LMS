"use client";
import { Course } from "@/schema/course";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { use, useEffect, useState } from "react";

type CourseInstructorViewPageProps = {
  params: Promise<{ id: string }>;
};

// This is where the user is redirected to after creating a course
const CourseInstructorViewPage = ({
  params,
}: CourseInstructorViewPageProps) => {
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
      <div className="flex flex-col gap-0 items-start">
        <h3 className="text-lms-purple-600">Create the Material</h3>
        <div className="label-sm">
          Don&apos;t worry, you can save your progress and come back to this
          page later (even after the course is published)!
        </div>
      </div>
    </main>
  );
};

export default CourseInstructorViewPage;

// 67c3b2ff7df5c8bcb43e1b6e
