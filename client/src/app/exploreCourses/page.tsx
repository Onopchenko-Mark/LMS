"use client";

import Card from "@/components/CourseCards/Card";
import SearchBar from "@/components/Inputs/SearchBar";
import { Course } from "@/schema/course.types";
import { useState } from "react";
import useLoadCourses from "@/hooks/useLoadCourses";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";

const ExplorePage = () => {
  const [search, setSearch] = useState<string>("");
  const [bufferSearch, setBufferSearch] = useState<string>("");
  const { courses, loadingCourses } = useLoadCourses({ coursesType: "public" });

  // TODO: replace with skeleton loading
  if (loadingCourses) return <LoadingSpinner text="Loading courses..." />;

  return (
    <div className="pt-[20vh] pb-[20vh] flex items-center justify-center flex-col gap-24">
      {/* title */}
      <header className="max-w-full flex items-center justify-center flex-col gap-6">
        <h1 className="text-center">Explore Courses</h1>

        {/* search bar */}
        <SearchBar
          placeholder="Find the course that's right for you"
          value={bufferSearch}
          onChange={(e) => setBufferSearch(e.target.value)}
          onClick={() => setSearch(bufferSearch)}
        />
      </header>

      <div className="w-full h-fit grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 px-[10%] gap-6">
        {Array.isArray(courses) ? (
          courses
            .filter((course: Course) =>
              course.title.toLowerCase().includes(search.toLowerCase())
            )
            .map((course: Course, index: number) => (
              <div key={index}>
                <Card type="explore" course={course} />
              </div>
            ))
        ) : (
          <div>No courses available to explore right now.</div>
        )}
      </div>
    </div>
  );
};

export default ExplorePage;
