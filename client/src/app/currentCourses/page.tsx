"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import api from "@/utils/axiosInstance";
import toast from "react-hot-toast";
import LoadingSpinner from "@/components/LoadingSpinner";
// import { useAuth } from "@/contexts/AuthContext";
import { AxiosError } from "axios";
// import Input from "@/components/Inputs/Input";
// import Select from "@/components/Inputs/Select";
// import { CourseOptions } from "@/constants/options";
// import Button from "@/components/Buttons/Button";
// import TextArea from "@/components/Inputs/TextArea";
import CourseCard from "@/components/CourseCard";
import { Course } from "@/schema/course";

export default function CoursesPage() {
  // const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL;

  // const { user, loading } = useAuth();
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  // const [isModalOpen, setIsModalOpen] = useState(false);
  // const [newCourseData, setNewCourseData] = useState<
  //   //Create barebones for use later
  //   Omit<
  //     Course,
  //     | "_id"
  //     | "instructor"
  //     | "students"
  //     | "tas"
  //     | "assignments"
  //     | "posts"
  //     | "createdAt"
  //     | "updatedAt"
  //   >
  // >({
  //   courseID: "",
  //   name: "",
  //   description: "",
  //   type: "public",
  // });
  // const [creating] = useState(false);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const response = await api.get("/courses/");
        setCourses(response.data);
      } catch (error) {
        if (error instanceof AxiosError) {
          setCourses([]);

          if (error.status !== 404) {
            const errorMessage =
              error instanceof AxiosError
                ? error.message
                : "An unexpected error occurred.";
            toast.error(errorMessage);
          }
        }
      } finally {
        setIsLoading(false);
      }
    };

    fetchCourses();
  }, []);

  {
    /* TODO: There is a bug need to be fixed. */
  }
  // useEffect(() => {
  //   if (!loading && !user) {
  //     router.replace("/login");
  //     toast.error("You must be logged in to view this page");
  //   }
  // }, [loading, user, router]);

  const handleCourseClick = (courseId: string) => {
    router.push(`/course/${courseId}`);
  };

  // Remove Later
  // const handleCreateCourseClick = () => {
  //   setIsModalOpen(true);
  // };

  // const handleModalClose = () => {
  //   setIsModalOpen(false);
  //   setNewCourseData({
  //     courseID: "",
  //     name: "",
  //     description: "",
  //     type: "public",
  //   });
  // };

  // const handleInputChange = (
  //   e: React.ChangeEvent<
  //     HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
  //   >
  // ) => {
  //   setNewCourseData({ ...newCourseData, [e.target.name]: e.target.value });
  // };

  // const handleCreateCourse = async (e: React.FormEvent) => {
  //   e.preventDefault(); // keep here cuz we want to show error message otherwise. We already have a page reload below
  //   //setCreating(true);

  //   try {
  //     const response = await fetch(`${serverUrl}/api/courses`, {
  //       method: "POST",
  //       headers: {
  //         "Content-Type": "application/json",
  //       },
  //       credentials: "include",
  //       body: JSON.stringify({
  //         ...newCourseData,
  //       }),
  //     });

  //     if (!response.ok) {
  //       const contentType = response.headers.get("content-type");

  //       if (contentType && contentType.includes("application/json")) {
  //         const data = await response.json();
  //         throw new Error(data.message || "Failed to create course");
  //       } else {
  //         const text = await response.text();
  //         throw new Error(text || "Failed to create course");
  //       }
  //     }

  //     handleModalClose();
  //     window.location.reload(); // Or refetch courses
  //     //setCreating(false);
  //   } catch (error) {
  //     const errorMessage =
  //       error instanceof Error
  //         ? error.message
  //         : "An unexpected error occurred.";
  //     toast.error(errorMessage);
  //   }
  // };

  return isLoading ? (
    <LoadingSpinner text="Loading courses..." />
  ) : (
    <div className="pt-[20vh] flex items-center justify-center flex-col gap-6">
      <h1>Your Courses</h1>

      {courses === null ? (
        <div>Loading courses...</div>
      ) : courses.length === 0 ? (
        <div>No courses found.</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {courses.map((course, index) => (
            <div key={index}>
              <CourseCard
                course={course}
                onClick={() => handleCourseClick(course._id)}
              />
            </div>
          ))}
        </div>
      )}

      {/* REMOVE LATER */}
      {/* <div className="fixed bottom-4 right-4">
        <Button
          text={"Create Course"}
          type={"button"}
          appearanceType={"normal"}
          onClick={handleCreateCourseClick}
        />
      </div> */}

      {/* Modal */}
      {/* {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="px-24 w-[35vw] max-h-[80vh] py-12 bg-white rounded-2xl flex-col justify-start items-center gap-12 inline-flex overflow-y-scroll relative no-scrollbar">
            <h3 className="w-full text-center">Create New Course</h3>
            <form onSubmit={handleCreateCourse}>
              <div className="self-stretch h-fit flex-col justify-start items-center gap-4 flex">
                <Input
                  type="text"
                  name="courseID"
                  label="Course ID"
                  value={newCourseData.courseID}
                  onChange={handleInputChange}
                  required
                />

                <Input
                  type="text"
                  name="name"
                  label="Course Name"
                  value={newCourseData.name}
                  onChange={handleInputChange}
                  required
                />

                <TextArea
                  label={"Description"}
                  name={"description"}
                  value={newCourseData.description}
                  onChange={handleInputChange}
                />

                <Select
                  label="Type"
                  id="type"
                  name="type"
                  value={newCourseData.type}
                  onChange={handleInputChange}
                  options={CourseOptions}
                />

                <Button
                  text={creating ? "Creating..." : "Create Course"}
                  appearanceType={"normal"}
                  type="submit"
                />

                <Button
                  text={"Cancel"}
                  appearanceType={"hollow"}
                  type="button"
                  onClick={handleModalClose}
                />
              </div>
            </form>
          </div>
        </div>
      )} */}
    </div>
  );
}
