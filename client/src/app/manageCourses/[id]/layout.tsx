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
import api from "@/utils/axiosInstance"; // Import your axios instance
import toast from "react-hot-toast"; // You might want to use toast for success messages
import handleAxiosError from "@/utils/handleAxiosError"; // Import your error handling utility
import { manageRedirect } from "@/utils/courseRole";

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
  const router = useRouter();

  const { course, role } = useCourseContext();
  // The tab comes from the URL (/manageCourses/:id/:tab), so a refresh keeps the right tab active;
  // a quiz opens from its module
  const tab = usePathname().split("/")[3];
  const selected = tab === "quizzes" ? "modules" : tab;
  const courseId = course?._id; // Extract the course ID from the course object
  // The status being requested, so only the clicked button shows progress
  const [pendingStatus, setPendingStatus] = useState<CourseStatus | null>(null);
  const statusUpdateLoading = pendingStatus !== null;

  const handleSetToDraft = async () => {
    await updateCourseStatus("Draft");
  };

  const handleSetToArchived = async () => {
    await updateCourseStatus("Archived");
  };

  const handlePublishCourse = async () => {
    await updateCourseStatus("Published");
  };

  // A failure is reported by the toast only, so nothing stale stays on the other tabs
  const updateCourseStatus = async (newStatus: CourseStatus) => {
    // The status buttons render only once the course is loaded.
    if (!courseId) return;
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
    <>
      <CourseShell title={course?.title} nav={<CourseNav selected={selected} />}>
        {children}
      </CourseShell>

      {role !== "instructor" ? null : course?.status === "Archived" || course?.status === "Draft" ? (
        <Button
          className="fixed bottom-4 right-4"
          text={
            statusUpdateLoading
              ? course?.status === "Archived"
                ? "Setting to Draft..."
                : "Publishing..."
              : course?.status === "Archived"
              ? "Set to Draft"
              : "Publish Course"
          }
          appearance={"normal"}
          onClick={
            course?.status === "Archived"
              ? handleSetToDraft
              : handlePublishCourse
          }
          disabled={statusUpdateLoading}
        />
      ) : course?.status === "Published" ? (
        <div className="fixed bottom-4 right-4 flex gap-2 z-50">
          <Button
            text={pendingStatus === "Draft" ? "Setting to Draft..." : "Set to Draft"}
            appearance={"normal"}
            onClick={handleSetToDraft}
            disabled={statusUpdateLoading}
          />
          <Button
            text={pendingStatus === "Archived" ? "Archiving..." : "Set to Archived"}
            appearance={"normal"}
            onClick={handleSetToArchived}
            disabled={statusUpdateLoading}
          />
        </div>
      ) : null}
    </>
  );
};
