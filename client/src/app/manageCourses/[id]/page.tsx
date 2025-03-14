"use client";
import { Course } from "@/schema/course.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { use, useEffect, useState } from "react";
import CourseNav from "./components/CourseNav";
import Module from "./components/Module";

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
    <div className="p-page flex flex-col gap-8">
      <h2>{course?.title}</h2>
      <div className="flex flex-col gap-0 items-start">
        <h3 className="text-lms-purple-600">Create the Material</h3>
        <div className="label-sm">
          Don&apos;t worry, you can save your progress and come back to this
          page later (even after the course is published)!
        </div>
      </div>
      <main className="w-full grid grid-cols-[1fr_3fr_1fr] gap-8">
        {/* Course Nav */}
        <CourseNav id={id} />

        {/* Course Content */}
        <div className="flex flex-col gap-8">
          {course?.modules.map((module, index) => (
            <Module key={index} index={index + 1} module={module} />
          ))}
        </div>
      </main>
    </div>
  );
};

export default CourseInstructorViewPage;
