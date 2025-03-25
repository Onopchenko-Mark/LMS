"use client";

import Card from "@/components/CourseCards/Card";
import NewCourseButton from "@/app/manageCourses/NewCourseButton";
import useProtectedPage from "@/hooks/useProtectedPage";
import useLoadCourses from "@/hooks/useLoadCourses";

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
      <div>
        {/* title */}
        <h1>Courses You Manage</h1>

        <div className="">
          <h3>Published Courses</h3>

          <div className="w-full h-fit grid lg:grid-cols-3 md:grid-cols-2 sm:grid-cols-1 gap-6">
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
      </div>

      <div>
        <h3>Draft Courses</h3>

        <div className="w-full h-fit grid lg:grid-cols-3 md:grid-cols-2 sm:grid-cols-1 gap-6">
          {draftCourses.map((course, index) => {
            return (
              <div key={index}>
                <Card type="manage" course={course} onDelete={refetch} />
              </div>
            );
          })}
          <div className="min-h-[50vh]">
            <NewCourseButton />
          </div>
        </div>
      </div>

      <div>
        <h3>Archived Courses</h3>

        <div className="w-full h-fit grid lg:grid-cols-3 md:grid-cols-2 gap-6">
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
            <div>No archived courses</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ManagePage;
