"use client";

import CreateCourseCard from "@/components/CourseCards/CreateCourseCard";
import ManageCourseCard from "@/components/CourseCards/ManageCourseCard";
import { useFetchManagingCourses } from "@/hooks/useFetchManagingCourses";
import { Course } from "@/schema/course";

const ManagePage = () => {
  const managingCourses: Course[] = useFetchManagingCourses();
  console.log(managingCourses);

  return (
    <div className="pt-[20vh] pb-[20vh] flex flex-col gap-24">
      {/* title */}
      <header className="flex items-center justify-center flex-col gap-6">
        <h1 className="text-center">Courses You Managing</h1>
      </header>

      <div className="ml-[10vw] mr-[10vw]">
        <h3>Published Courses</h3>

        <div className="w-full h-fit grid grid-cols-3 gap-6">
          {managingCourses.map((course, index) => (
            <div key={index}>
              <ManageCourseCard
                courseId={course._id}
                title={course.name}
                status={"Published"}
                students={course.students.length}
                price={0}
                lessons={0}
                duration={""}
                updatedDate={
                  course.updatedAt ? course.updatedAt.split("T")[0] : ""
                }
              />
            </div>
          ))}
        </div>
      </div>

      <div className="ml-[10vw]">
        <h3>Draft Courses</h3>

        <div className="grid grid-cols-4 gap-6">
          {/* TODO: Navigation to Create Course Page */}
          <CreateCourseCard onClick={() => {}} />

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
