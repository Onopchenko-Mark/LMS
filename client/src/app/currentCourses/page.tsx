"use client";

import { useRouter } from "next/navigation";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import useProtectedPage from "@/hooks/useProtectedPage";
import Card from "@/components/CourseCards/Card";
import useLoadCourses from "@/hooks/useLoadCourses";

export default function CoursesPage() {
  const router = useRouter();
  const { courses, loadingCourses } = useLoadCourses({
    coursesType: "enrolled",
  });

  const checkAuthorized = useProtectedPage();
  if (checkAuthorized) return checkAuthorized;

  const handleCourseClick = (courseId: string) => {
    router.push(`/currentCourses/${courseId}`);
  };

  if (loadingCourses) return <LoadingSpinner text="Loading courses..." />;

  return (
    <div className="pt-[20vh] pb-[20vh] flex flex-col gap-24">
      <header className="flex items-center justify-center flex-col gap-6">
        <h1 className="text-center">Your Courses</h1>
      </header>

      <div className="ml-[10vw] mr-[10vw]">
        <h3>In Progress ({Array.isArray(courses) ? courses.length : 0})</h3>

        {Array.isArray(courses) ? (
          <div className="w-full h-fit grid lg:grid-cols-3 md:grid-cols-2 gap-6">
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
        ) : (
          <div>No published courses yet.</div> // Render something if empty?
        )}
      </div>

      <div className="ml-[10vw] mr-[10vw]">
        <h3>Complete (0)</h3>
      </div>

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
