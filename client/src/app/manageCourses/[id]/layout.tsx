"use client";

import { use, useEffect, useState } from "react";
import CourseNav from "./CourseNav";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import {
  CourseContextProvider,
  useCourseContext,
} from "@/context/CourseContext";
import Button from "@/components/Buttons/Button";
import CourseShell from "@/components/layouts/CourseShell";
import { usePathname, useRouter } from "next/navigation";
import api from "@/utils/axiosInstance";
import toast from "react-hot-toast";
import handleAxiosError from "@/utils/handleAxiosError";
import { manageRedirect } from "@/utils/courseRole";
import { useAuth } from "@/context/AuthContext";

type CourseStatus = "Published" | "Draft" | "Archived";

type CourseInstructorViewPageProps = {
  params: Promise<{ id: string }>;
  children: React.ReactNode;
};

// This is where the user is redirected to after creating a course
const CourseInstructorViewLayout = ({
  params,
  children,
}: CourseInstructorViewPageProps) => {
  const { id } = use(params);
  const pathname = usePathname();

  // Check if the pathname matches the specific route (exercise view)
  const isExcludedRoute = /^\/manageCourses\/[^/]+\/exercises\/[^/]+$/.test(
    pathname
  );

  return (
    <CourseContextProvider id={id}>
      <StaffOnly id={id}>
        {isExcludedRoute ? (
          <>{children}</>
        ) : (
          <CourseInstructorViewContent>{children}</CourseInstructorViewContent>
        )}
      </StaffOnly>
    </CourseContextProvider>
  );
};

export default CourseInstructorViewLayout;

// Students go to the student view, a TA to a page they may open, and anyone else (or a course
// that failed to load) to the course list, instead of seeing empty manage pages.
const StaffOnly = ({ id, children }: { id: string; children: React.ReactNode }) => {
  const router = useRouter();
  const tab = usePathname().split("/")[3];
  const { role, loadingCourse } = useCourseContext();
  const target = loadingCourse ? null : manageRedirect(id, role, tab);

  useEffect(() => {
    if (target) router.replace(target);
  }, [router, target]);

  if (loadingCourse || target) return <LoadingSpinner text="Loading course..." />;
  return <>{children}</>;
};

// Separate component to use CourseContext inside the provider
const CourseInstructorViewContent = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { course, role } = useCourseContext();
  // The tab comes from the URL (/manageCourses/:id/:tab), so a refresh keeps the right tab active;
  // a quiz opens from its module
  const tab = usePathname().split("/")[3];
  const selected = tab === "quizzes" ? "modules" : tab;

  return (
    <CourseShell
      title={course?.title}
      actions={role === "instructor" && course && <StatusControls courseId={course._id} status={course.status} />}
      nav={<CourseNav selected={selected} />}
    >
      {children}
    </CourseShell>
  );
};

// The statuses a course can move to from each one: [target, label, label while saving].
const MOVES: Record<CourseStatus, [CourseStatus, string, string][]> = {
  Published: [
    ["Draft", "Set to Draft", "Setting to Draft..."],
    ["Archived", "Set to Archived", "Archiving..."],
  ],
  Draft: [["Published", "Publish Course", "Publishing..."]],
  Archived: [["Draft", "Set to Draft", "Setting to Draft..."]],
};

// The instructor's status buttons, beside the course title. Demo accounts share the demo courses,
// so the server refuses them a status change and the buttons are disabled with the reason.
const StatusControls = ({ courseId, status }: { courseId: string; status: CourseStatus }) => {
  const router = useRouter();
  const demo = useAuth().user?.demo === true;
  // The status being requested, so only the clicked button shows progress
  const [pendingStatus, setPendingStatus] = useState<CourseStatus | null>(null);

  // A failure is reported by the toast only, so nothing stale stays on the other tabs
  const updateCourseStatus = async (newStatus: CourseStatus) => {
    setPendingStatus(newStatus);
    try {
      await api.put(`/courses/status/${courseId}`, { status: newStatus });
      toast.success(`Course status updated to ${newStatus} successfully!`);
      router.push("/manageCourses");
    } catch (error) {
      handleAxiosError(error);
    } finally {
      setPendingStatus(null);
    }
  };

  return (
    <div className="flex flex-col gap-2 items-start sm:items-end">
      <div className="flex flex-wrap gap-3">
        {MOVES[status].map(([next, label, saving]) => (
          <Button
            key={next}
            text={pendingStatus === next ? saving : label}
            appearance={next === "Published" ? "normal" : "hollow"}
            className="whitespace-nowrap"
            onClick={() => updateCourseStatus(next)}
            disabled={demo || pendingStatus !== null}
          />
        ))}
      </div>
      {demo && <p className="label-sm">{"Demo accounts cannot change a course's status."}</p>}
    </div>
  );
};
