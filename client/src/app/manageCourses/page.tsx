"use client";

import Card from "@/components/CourseCards/Card";
import EmptyState from "@/components/EmptyState";
import LinkButton from "@/components/Buttons/LinkButton";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import useProtectedPage from "@/hooks/useProtectedPage";
import useLoadCourses from "@/hooks/useLoadCourses";
import LoadError from "@/components/LoadError";

const SECTIONS = [
  { status: "Published", title: "Published Courses" },
  { status: "Draft", title: "Draft Courses" },
  { status: "Archived", title: "Archived Courses" },
] as const;

const ManagePage = () => {
  const { courses, loadingCourses, failed, refetch } = useLoadCourses({
    coursesType: "managing",
  });
  const managed = Array.isArray(courses) ? courses.filter(Boolean) : [];

  const checkAuth = useProtectedPage();
  if (checkAuth) return checkAuth;

  if (loadingCourses) return <LoadingSpinner text="Loading courses you manage..." />;
  if (failed)
    return (
      <div className="p-page flex flex-col gap-10">
        <h1>Courses You Manage</h1>
        <LoadError text="Could not load the courses you manage." onRetry={refetch} />
      </div>
    );

  return (
    <div className="p-page flex flex-col gap-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1>Courses You Manage</h1>
        {managed.length > 0 && <LinkButton text="Create a course" href="/createCourse" />}
      </header>

      {!managed.length && (
        <EmptyState
          art="nest"
          title="You are not teaching any courses yet"
          text="Create a course, add its modules, assignments and quizzes, then publish it when it is ready for students."
        >
          <LinkButton text="Create a course" href="/createCourse" />
        </EmptyState>
      )}

      {/* A status nobody has a course in is left out, except Published: that one says what to do */}
      {SECTIONS.map(({ status, title }) => {
        const shown = managed.filter((course) => course.status === status);
        if (!managed.length || (!shown.length && status !== "Published")) return null;
        return (
          <div key={status} className="flex flex-col gap-4">
            <h3 className="text-lms-purple-600">{title}</h3>
            {shown.length ? (
              <div className="w-full h-fit grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {shown.map((course) => (
                  <div key={course._id}>
                    <Card type="manage" course={course} onDelete={refetch} />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                compact
                title="Nothing published yet"
                text="Students cannot see a draft. Open one and select Publish Course when it is ready."
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ManagePage;
