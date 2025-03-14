"use client";

import Card from "@/components/CourseCards/Card";
import NewCourseButton from "@/app/manageCourses/NewCourseButton";
import useProtectedPage from "@/hooks/useProtectedPage";
import useLoadCourses from "@/hooks/useLoadCourses";
import { CourseContextProvider } from "@/contexts/CourseContext";

const ManagePage = () => {
  const { courses, loadingCourses, refetch } = useLoadCourses({
    coursesType: "managing",
  });

  const checkAuth = useProtectedPage();
  if (checkAuth) return checkAuth;

  if (loadingCourses) return <div>Loading courses you manage...</div>;

  return (
    <div className="p-page flex flex-col gap-24">
      {/* title */}
      <h1>Courses You Manage</h1>

      <div className="">
        <h3>Published Courses</h3>

        <div className="w-full h-fit grid grid-cols-3 gap-6">
          {Array.isArray(courses) ? ( // Check if courses is an array
            courses.map((course, index) => {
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

      <div className="">
        <h3>Draft Courses</h3>

        <div className="w-full h-fit grid grid-cols-3 gap-6">
          <NewCourseButton />

          {/* TODO: Draft Courses */}
        </div>
      </div>

      <div className="w-full h-fi grid grid-cols-3 gap-6">
        <h3>Archived Courses</h3>

        {/* TODO: Archived Courses */}
      </div>
    </div>
  );
};

export default ManagePage;
