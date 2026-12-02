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
import CourseShell from "@/components/layouts/CourseShell";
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
  // The tab comes from the URL (/currentCourses/:id/:tab), so a refresh keeps the right tab active
  const pathname = usePathname();
  const tab = pathname.split("/")[3];
  const selected = tab === "quizzes" ? "modules" : tab; // a quiz opens from its module
  const { course, role, loadingCourse } = useCourseContext();

  if (!loadingCourse && !course)
    return <ErrorScreen text={"Couldn't load course info"} />;
  if (loadingCourse) return <LoadingSpinner text="Loading course..." />;

  return (
    <CourseShell
      title={course?.title}
      nav={<CourseNav selected={selected} />}
      aside={course && role === "student" && <CourseDeadlines courseId={course._id} />}
    >
      {children}
    </CourseShell>
  );
};

// The course's next 5 deadlines, reloaded when a course page calls refreshDeadlines.
const CourseDeadlines = ({ courseId }: { courseId: string }) => {
  const deadlines = useDeadlines(courseId, 60, useCourseContext().deadlinesVersion);
  return (
    <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-8">
      <div className="label-bold">Upcoming</div>
      {deadlines ? (
        <DeadlineList deadlines={deadlines.slice(0, 5)} empty="Nothing due soon" emptyHint="This course's next deadlines show up here." />
      ) : (
        <LoadingSpinner text="Loading..." className="flex flex-col items-center gap-2 py-4" />
      )}
    </aside>
  );
};
