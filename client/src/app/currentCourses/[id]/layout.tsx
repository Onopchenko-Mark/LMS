"use client";

import { useParams, usePathname } from "next/navigation";
import {
  CourseContextProvider,
  useCourseContext,
} from "@/context/CourseContext";
import ErrorScreen from "@/components/layouts/ErrorScreen";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import { useState } from "react";
import { CoursePages, pageToInfo } from "./constants";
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
  const [selected, setSelected] = useState<keyof typeof CoursePages>("modules");

  const { course, loadingCourse } = useCourseContext();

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
      <main className="w-full grid grid-cols-[1fr_3fr_1fr] gap-8">
        {/* Course Nav */}
        <CourseNav selected={selected} setSelected={setSelected} />
        {/* Page Content */}
        <div className="flex w-full flex-col gap-4 items-start">{children}</div>
      </main>
    </div>
  );
};
