"use client";

import Link from "next/link";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import useProtectedPage from "@/hooks/useProtectedPage";
import Card from "@/components/CourseCards/Card";
import EmptyState, { emptyLink } from "@/components/EmptyState";
import LinkButton from "@/components/Buttons/LinkButton";
import useLoadCourses from "@/hooks/useLoadCourses";
import LoadError from "@/components/LoadError";

export default function CoursesPage() {
  const { courses, loadingCourses, failed, refetch } = useLoadCourses({
    coursesType: "enrolled",
  });

  const checkAuthorized = useProtectedPage();
  if (checkAuthorized) return checkAuthorized;

  if (loadingCourses) return <LoadingSpinner text="Loading courses..." />;

  return (
    <div className="p-page flex flex-col gap-10">
      <header>
        <h1>Your Courses</h1>
      </header>

      {failed ? (
        <LoadError text="Could not load your courses." onRetry={refetch} />
      ) : Array.isArray(courses) && courses.length ? (
        <div className="flex flex-col gap-4">
          <h3 className="text-lms-purple-600">In Progress ({courses.length})</h3>

          <div className="w-full h-fit grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => (
              <div key={course._id}>
                <Card type="current" course={course} />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <EmptyState
          art="nest"
          title="You are not enrolled in any courses yet"
          text="Courses you join show up here, with their modules, assignments and grades one click away."
        >
          <LinkButton text="Explore courses" href="/exploreCourses" />
          <Link href="/dashboard" className={emptyLink}>
            Back to dashboard
          </Link>
        </EmptyState>
      )}
    </div>
  );
}
