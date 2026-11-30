"use client";

import Card from "@/components/CourseCards/Card";
import useProtectedPage from "@/hooks/useProtectedPage";
import useLoadCourses from "@/hooks/useLoadCourses";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";

const ManagePage = () => {
  const { courses, loadingCourses, refetch } = useLoadCourses({
    coursesType: "managing",
  });
  const publishedCourses = Array.isArray(courses)
    ? courses.filter((course) => course && course.status === "Published")
    : [];
  const draftCourses = Array.isArray(courses)
    ? courses.filter((course) => course && course.status === "Draft")
    : [];
  const archivedCourses = Array.isArray(courses)
    ? courses.filter((course) => course && course.status === "Archived")
    : [];

  const checkAuth = useProtectedPage();
  if (checkAuth) return checkAuth;

  if (loadingCourses) return <div>Loading courses you manage...</div>;

  return (
    <div className="p-page flex flex-col gap-24">
      {/* title */}
      <header>
        <h1>Courses You Manage</h1>
      </header>

      <div className="flex flex-col gap-4">
        <h3 className="text-lms-purple-600">Published Courses</h3>

        <div className="w-full h-fit grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.isArray(publishedCourses) && publishedCourses.length > 0 ? (
            publishedCourses.map((course, index) => {
              return (
                <div key={index}>
                  <Card type="manage" course={course} onDelete={refetch} />
                </div>
              );
            })
          ) : (
            <div>No published courses yet.</div> // Render something if empty?
          )}
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <h3 className="text-lms-purple-600">Draft Courses</h3>

        <div className="w-full h-fit grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {draftCourses.map((course, index) => {
            return (
              <div key={index}>
                <Card type="manage" course={course} onDelete={refetch} />
              </div>
            );
          })}

          <NewCourseButton />
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <h3 className="text-lms-purple-600">Archived Courses</h3>

        <div className="w-full h-fit grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.isArray(archivedCourses) && archivedCourses.length > 0 ? (
            archivedCourses
              .filter((course) => course.status === "Archived")
              .map((course, index) => {
                return (
                  <div key={index}>
                    <Card type="manage" course={course} onDelete={refetch} />
                  </div>
                );
              })
          ) : (
            <div className="label-sm">No archived courses</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ManagePage;

const NewCourseButton = () => {
  const router = useRouter();

  return (
    <button
      className="relative w-full h-full overflow-hidden rounded-xl shadow-medium border-2 border-lms-purple-600 cursor-pointer button-hover-effect min-h-[50vh]"
      onClick={() => router.push("/createCourse")}
    >
      <Plus className="text-lms-purple-600 absolute inset-0 m-auto" size={64} />
      <div className="label text-lms-purple-600 flex items-end justify-center h-full w-full">
        Create a new course
      </div>
    </button>
  );
};
