"use client";

import { useParams, usePathname } from "next/navigation";
import {
  CourseContextProvider,
  useCourseContext,
} from "@/context/CourseContext";
import ErrorScreen from "@/components/layouts/ErrorScreen";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import DeadlineList from "@/components/DeadlineList";
import useDeadlines from "@/hooks/useDeadlines";
import { pageToInfo } from "./constants";
import CourseNav from "./CourseNav";

const CourseStudentViewLayout = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { id } = useParams<{ id: string }>();
  const pathname = usePathname();

  // Check if the pathname matches the specific route (exercise view)
  const isExcludedRoute = /^\/currentCourses\/[^/]+\/exercises\/[^/]+$/.test(
    pathname
  );

  return (
    <CourseContextProvider id={id}>
      {isExcludedRoute ? (
        <>{children}</>
      ) : (
        <CourseStudentViewContent>{children}</CourseStudentViewContent>
      )}
    </CourseContextProvider>
  );
};

export default CourseStudentViewLayout;

const CourseStudentViewContent = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  // The tab comes from the URL (/currentCourses/:id/:tab), so a refresh keeps the right heading
  const pathname = usePathname();
  const selected = pathname.split("/")[3];
  const { course, role, loadingCourse } = useCourseContext();

  if (!loadingCourse && !course)
    return <ErrorScreen text={"Couldn't load course info"} />;
  if (loadingCourse) return <LoadingSpinner text="Loading course..." />;

  return (
    <div className="p-page flex flex-col gap-8">
      <h2>{course?.title}</h2>
      <div className="flex flex-col gap-0 items-start">
        <h3 className="text-lms-purple-600">{pageToInfo[selected]?.title}</h3>
        <div className="label-sm">{pageToInfo[selected]?.description}</div>
      </div>
      <main className="w-full flex flex-col gap-8 lg:grid lg:grid-cols-[1fr_3fr_1fr]">
        {/* Course Nav */}
        <CourseNav selected={selected} />
        {/* Page Content */}
        <div className="flex w-full min-w-0 flex-col gap-4 items-start">{children}</div>
        {course && role === "student" && <CourseDeadlines courseId={course._id} />}
      </main>
    </div>
  );
};

// The course's next 5 deadlines, reloaded when a course page calls refreshDeadlines.
const CourseDeadlines = ({ courseId }: { courseId: string }) => {
  const deadlines = useDeadlines(courseId, 60, useCourseContext().deadlinesVersion);
  return (
    <aside className="flex min-w-0 flex-col gap-4">
      <div className="label-bold">Upcoming</div>
      {deadlines ? (
        <DeadlineList deadlines={deadlines.slice(0, 5)} empty="Nothing due soon" />
      ) : (
        <LoadingSpinner text="Loading..." className="flex flex-col items-center gap-2 py-4" />
      )}
    </aside>
  );
};
