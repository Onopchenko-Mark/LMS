"use client";
import { use, useEffect, useState } from "react";
import CourseNav from "./CourseNav";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import ErrorScreen from "@/components/layouts/ErrorScreen";
import {
  CourseContextProvider,
  useCourseContext,
} from "@/contexts/CourseContext";
import Button from "@/components/Buttons/Button";
import { CoursePages, pageToInfo } from "./constants";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";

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
  const router = useRouter();

  const { course, loadingCourse } = useCourseContext();
  // TODO: change the edit page title and subtitles depending on the current page
  const [selected, setSelected] = useState<keyof typeof CoursePages>("modules");

  if (!loadingCourse && !course)
    return <ErrorScreen text={"Couldn't load course info"} />;
  if (loadingCourse) return <LoadingSpinner text="Loading course..." />;

  const publishCourse = async () => {
    if (!course) {
      return;
    }

    try {
      await api.put(`/courses/status/${course._id}`, {
        status: "Published",
      });
      toast.success("Successfully Publish the Course.");
      router.push("/manageCourses");
    } catch (error) {
      handleAxiosError(error);
    }
  };

  return (
    <div className="p-page flex flex-col gap-8">
      <h2>{course?.title}</h2>
      <div className="flex flex-col gap-0 items-start">
        <h3 className="text-lms-purple-600">{pageToInfo[selected].title}</h3>
        <div className="label-sm">{pageToInfo[selected].description}</div>
      </div>
      <main className="w-full grid grid-cols-[1fr_3fr_1fr] gap-8">
        {/* Course Nav */}
        <CourseNav selected={selected} setSelected={setSelected} />
        {/* Page Content */}
        <div className="flex w-full flex-col gap-4 items-start">{children}</div>
      </main>

      <Button
        className="fixed bottom-4 right-4"
        text={"Publish Course"}
        appearanceType={"normal"}
        onClick={publishCourse}
      />
    </div>
  );
};
