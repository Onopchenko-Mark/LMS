"use client";

import Card from "@/components/CourseCards/Card";
import CreateCourseCard from "@/components/CourseCards/CreateCourseCard";
import useProtectedPage from "@/hooks/useProtectedPage";
import useLoadCourses from "@/hooks/useLoadCourses";

const ManagePage = () => {
  const { courses, loadingCourses } = useLoadCourses({
    coursesType: "managing",
  });

  const checkAuth = useProtectedPage();
  if (checkAuth) return checkAuth;

  if (loadingCourses) return <div>Loading courses you manage...</div>;

  return (
    <div className="pt-[20vh] pb-[20vh] flex flex-col gap-24">
      {/* title */}
      <header className="flex items-center justify-center flex-col gap-6">
        <h1 className="text-center">Courses You Manage</h1>
      </header>

      <div className="ml-[10vw] mr-[10vw]">
        <h3>Published Courses</h3>

        <div className="w-full h-fit grid grid-cols-3 gap-6">
          {Array.isArray(courses) ? ( // Check if courses is an array
            courses.map((course, index) => {
              return (
                <>
                  <div key={index}>
                    <Card type="manage" course={course} />
                  </div>
                </>
              );
            })
          ) : (
            <div>No published courses yet.</div> // Render something if empty?
          )}
        </div>
      </div>

      <div className="ml-[10vw]">
        <h3>Draft Courses</h3>

        <div className="grid grid-cols-4 gap-6">
          {/* TODO: Navigation to Create Course Page */}
          <CreateCourseCard />

          {/* TODO: Draft Courses */}
        </div>
      </div>

      <div className="ml-[10vw]">
        <h3>Archived Courses</h3>

        {/* TODO: Archived Courses */}
      </div>
    </div>
  );
};

export default ManagePage;
