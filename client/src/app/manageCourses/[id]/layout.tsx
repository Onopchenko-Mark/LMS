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
import { useRouter } from "next/navigation";
import api from "@/utils/axiosInstance"; // Import your axios instance
import toast from "react-hot-toast"; // You might want to use toast for success messages
import handleAxiosError from "@/utils/handleAxiosError"; // Import your error handling utility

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

  const { course, loadingCourse, fetchCourse } = useCourseContext();
  // TODO: change the edit page title and subtitles depending on the current page
  const [selected, setSelected] = useState<keyof typeof CoursePages>("modules");
  const courseId = course?._id; // Extract the course ID from the course object
  const [statusUpdateLoading, setStatusUpdateLoading] = useState(false);
  const [statusUpdateError, setStatusUpdateError] = useState<string | null>(
    null
  );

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
      const handleSetToDraft = async () => {
        await updateCourseStatus("Draft");
      };

      const handleSetToArchived = async () => {
        await updateCourseStatus("Archived");
      };

      const handlePublishCourse = async () => {
        await updateCourseStatus("Published");
      };

      const updateCourseStatus = async (
        newStatus: "Published" | "Draft" | "Archived"
      ) => {
        if (!courseId) {
          console.error("Course ID not found.");
          return;
        }

        setStatusUpdateLoading(true);
        setStatusUpdateError(null);

        try {
          const response = await api.put(`/courses/status/${courseId}`, {
            status: newStatus,
          });

          if (response.status === 200) {
            toast.success(
              `Course status updated to ${newStatus} successfully!`
            );
            // Optionally, you can refresh the course data in the context
            fetchCourse(courseId);
          } else {
            handleAxiosError({ response });
            setStatusUpdateError(
              `Failed to update course status to ${newStatus}.`
            );
          }
        } catch (error: any) {
          handleAxiosError(error);
          setStatusUpdateError(
            error.message || "An unexpected error occurred."
          );
        } finally {
          setStatusUpdateLoading(false);
        }
      };

      return (
        <div className="p-page flex flex-col gap-8">
          <h2>{course?.title}</h2>
          <div className="flex flex-col gap-0 items-start">
            <h3 className="text-lms-purple-600">
              {pageToInfo[selected].title}
            </h3>
            <div className="label-sm">{pageToInfo[selected].description}</div>
          </div>
          <main className="w-full grid grid-cols-[1fr_3fr_1fr] gap-8">
            {/* Course Nav */}
            <CourseNav selected={selected} setSelected={setSelected} />
            {/* Page Content */}
            <div className="flex w-full flex-col gap-4 items-start">
              {children}
            </div>
          </main>

          <Button
            className="fixed bottom-4 right-4"
            text={"Publish Course"}
            appearanceType={"normal"}
            onClick={publishCourse}
          />
          {statusUpdateError && (
            <div className="text-red-500">{statusUpdateError}</div>
          )}

          {course?.status === "Archived" || course?.status === "Draft" ? (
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
              appearanceType={"normal"}
              onClick={
                course?.status === "Archived"
                  ? handleSetToDraft
                  : handlePublishCourse
              }
              disabled={statusUpdateLoading}
            />
          ) : course?.status === "Published" ? (
            <div className="fixed bottom-4 right-4 flex gap-2">
              <Button
                text={
                  statusUpdateLoading ? "Setting to Draft..." : "Set to Draft"
                }
                appearanceType={"normal"}
                onClick={handleSetToDraft}
                disabled={statusUpdateLoading}
              />
              <Button
                text={statusUpdateLoading ? "Archiving..." : "Set to Archived"}
                appearanceType={"normal"}
                onClick={handleSetToArchived}
                disabled={statusUpdateLoading}
              />
            </div>
          ) : null}
        </div>
      );
    }
  };
};
