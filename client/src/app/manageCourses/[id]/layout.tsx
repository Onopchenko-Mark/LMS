"use client";
import { use, useEffect, useState } from "react";
import CourseNav from "./CourseNav";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import ErrorScreen from "@/components/layouts/ErrorScreen";
import {
  CourseContextProvider,
  useCourseContext,
} from "@/contexts/CourseContext";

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

  return (
    <CourseContextProvider id={id}>
      <CourseInstructorViewContent>{children}</CourseInstructorViewContent>
    </CourseContextProvider>
  );
};

export default CourseInstructorViewLayout;

// Separate component to use CourseContext inside the provider
const CourseInstructorViewContent = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { course, loadingCourse } = useCourseContext();
  // TODO: change the edit page title and subtitles depending on the current page
  const [pageTitle, setPageTitle] = useState("");
  const [pageSubtitle, setPageSubtitle] = useState("");

  if (!loadingCourse && !course)
    return <ErrorScreen text={"Couldn't load course info"} />;
  if (loadingCourse) return <LoadingSpinner text="Loading course..." />;

  return (
    <div className="p-page flex flex-col gap-8">
      <h2>{course?.title}</h2>
      <div className="flex flex-col gap-0 items-start">
        <h3 className="text-lms-purple-600">Create the Material</h3>
        <div className="label-sm">
          Don&apos;t worry, you can save your progress and come back to this
          page later (even after the course is published)!
        </div>
      </div>
      <main className="w-full grid grid-cols-[1fr_3fr_1fr] gap-8">
        {/* Course Nav */}
        <CourseNav />
        {/* Page Content */}
        <div className="flex w-full flex-col gap-4 items-start">{children}</div>
      </main>
    </div>
  );
};
