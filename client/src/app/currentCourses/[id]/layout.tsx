"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import toast from "react-hot-toast";
import {
  CourseContextProvider,
  useCourseContext,
} from "@/context/CourseContext";
import ErrorScreen from "@/components/layouts/ErrorScreen";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import DeadlineList from "@/components/DeadlineList";
import useDeadlines from "@/hooks/useDeadlines";
import CourseShell from "@/components/layouts/CourseShell";
import LoadError from "@/components/LoadError";
import EmptyState, { emptyLink } from "@/components/EmptyState";
import Button from "@/components/Buttons/Button";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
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
      <MembersOnly id={id}>
        {isExcludedRoute ? (
          <>{children}</>
        ) : (
          <CourseStudentViewContent>{children}</CourseStudentViewContent>
        )}
      </MembersOnly>
    </CourseContextProvider>
  );
};

export default CourseStudentViewLayout;

// A signed-in caller with no role in the course. The server only sends a non-member a course that
// is Public and Published, so offer to join it instead of showing member pages that cannot load.
const MembersOnly = ({ id, children }: { id: string; children: React.ReactNode }) => {
  const { course, role, loadingCourse, fetchCourse } = useCourseContext();
  const [joining, setJoining] = useState(false);
  if (loadingCourse || !course || role) return <>{children}</>;

  const join = async () => {
    setJoining(true);
    try {
      await api.post(`/courses/${id}/join`);
      toast.success(`You joined ${course.title}`);
      await fetchCourse(id);
    } catch (error) {
      handleAxiosError(error);
    }
    setJoining(false);
  };

  return (
    <div className="w-full min-h-page p-page flex items-center justify-center">
      <EmptyState art="nest" className="max-w-2xl [overflow-wrap:anywhere]" title={course.title} text="You are not enrolled in this course.">
        <Button text={joining ? "Joining..." : "Join course"} disabled={joining} onClick={join} />
        <Link href="/exploreCourses" className={emptyLink}>
          Explore courses
        </Link>
      </EmptyState>
    </div>
  );
};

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
  const { deadlines, failed, retry } = useDeadlines(courseId, 60, useCourseContext().deadlinesVersion);
  return (
    <aside className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-8">
      <div className="label-bold">Upcoming</div>
      {deadlines ? (
        <DeadlineList deadlines={deadlines.slice(0, 5)} empty="Nothing due soon" emptyHint="This course's next deadlines show up here." />
      ) : failed ? (
        <LoadError compact text="Could not load deadlines." onRetry={retry} />
      ) : (
        <LoadingSpinner text="Loading..." className="flex flex-col items-center gap-2 py-4" />
      )}
    </aside>
  );
};
