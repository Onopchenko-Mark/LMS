"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import LoadingSpinner from "@/components/LoadingSpinner";
import Button from "@/components/Buttons/Button";
import ExploreCourseCard from "@/components/CourseCards/ExploreCourseCard";
import { Course } from "@/schema/course";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import useAuthRedirect from "@/hooks/useAuthRedirect";
import { useAuth } from "@/contexts/AuthContext";

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const router = useRouter();
  const { user, loading } = useAuth();
  const checkAuth = useAuthRedirect({ user, loading });


  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setIsLoading(true);
        const response = await api.get("/courses/");
        setCourses(response.data);
      } catch (error) {
        handleAxiosError(error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCourses();
  }, []);

  const handleCourseClick = (courseId: string) => {
    router.push(`/currentCourses/${courseId}`);
  };

  if (checkAuth) return checkAuth;

  if (isLoading) return <LoadingSpinner text="Loading courses..." />;

  return (
    <div className="pt-[20vh] flex items-center justify-center flex-col gap-6">
      <h1>Your Courses</h1>

      {courses === null ? (
        <div>Loading courses...</div>
      ) : courses.length === 0 ? (
        <div>No courses found.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {courses.map((course, index) => (
            <div key={index}>
              <CourseCard
                course={course}
                onClick={() => handleCourseClick(course._id)}
              />
            </div>
          ))}
        </div>
      )}

      {/* REMOVE LATER */}
      {/* <div className="fixed bottom-4 right-4">
        <Button
          text={"Create Course"}
          type={"button"}
          appearanceType={"normal"}
          onClick={() => router.push("/createCourse")}
        />
      </div> */}
    </div>
  );
}
