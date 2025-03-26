"use client";

import { useRouter } from "next/navigation";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import useProtectedPage from "@/hooks/useProtectedPage";
import Card from "@/components/CourseCards/Card";
import useLoadCourses from "@/hooks/useLoadCourses";
import { Compass } from "lucide-react";
import { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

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
    <div className="p-page flex flex-col gap-24">
      <header>
        <h1>Your Courses</h1>
      </header>

      <div className="flex flex-col gap-4">
        <h3 className="text-lms-purple-600">
          In Progress {courses.length ? `(${courses.length})` : ""}
        </h3>

        <div className="w-full h-fit grid lg:grid-cols-3 md:grid-cols-2 sm:grid-cols-1 gap-6">
          {Array.isArray(courses) && courses.length ? (
            courses.map((course, index) => (
              <div key={index}>
                <Card
                  type="current"
                  course={course}
                  onClick={() => handleCourseClick(course._id)}
                />
              </div>
            ))
          ) : (
            <ExploreCourseButton router={router} />
          )}
        </div>
      </div>

      {/*
      <div className="ml-[10vw] mr-[10vw]">
        <h3>Complete (0)</h3>
      </div> */}
    </div>
  );
}

// Renders if the user has no courses they are enrolled in
const ExploreCourseButton = ({ router }: { router: AppRouterInstance }) => {
  return (
    <button
      className="relative w-full h-full overflow-hidden rounded-xl shadow-medium border-2 border-lms-purple-600 cursor-pointer button-hover-effect min-h-[50vh]"
      onClick={() => router.push("/exploreCourses")}
    >
      <Compass
        className="text-lms-purple-600 absolute inset-0 m-auto"
        size={64}
      />
      <div className="label text-lms-purple-600 flex items-end justify-center h-full w-full">
        Find a Course to Join
      </div>
    </button>
  );
};
