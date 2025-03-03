"use client";

import { useRouter } from "next/navigation";
import LoadingSpinner from "@/components/LoadingSpinner";
import Button from "@/components/Buttons/Button";
import useProtectedPage from "@/hooks/useProtectedPage";
import Card from "@/components/CourseCards/Card";
import useLoadCourses from "@/hooks/useLoadCourses";

export default function CoursesPage() {
  const router = useRouter();
  const { courses, loadingCourses } = useLoadCourses({
    coursesType: "current",
  });

  const checkAuthorized = useProtectedPage();
  if (checkAuthorized) return checkAuthorized;

  const handleCourseClick = (courseId: string) => {
    router.push(`/currentCourses/${courseId}`);
  };

  if (loadingCourses) return <LoadingSpinner text="Loading courses..." />;

  return (
    <div className="pt-[20vh] flex items-center justify-center flex-col gap-6">
      <h1>Your Courses</h1>

      {courses.length === 0 ? (
        <div>No courses found.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {courses.map((course, index) => (
            <div key={index}>
              <Card
                type="current"
                course={course}
                onClick={() => handleCourseClick(course._id)}
              />
            </div>
          ))}
        </div>
      )}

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
