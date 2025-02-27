"use client";

import ExploreCourseCard from "@/components/CourseCards/ExploreCourseCard";
import SearchBar from "@/components/Inputs/SearchBar";
import { useFetchPublicCourses } from "@/hooks/useFetchPublicCourses";
import { Course } from "@/schema/course";
import { useState } from "react";

const ExplorePage = () => {
  const [search, setSearch] = useState<string>("");
  const [bufferSearch, setBufferSearch] = useState<string>("");
  const publicCourses = useFetchPublicCourses();

  return (
    <div className="pt-[20vh] pb-[20vh] flex items-center justify-center flex-col gap-24">
      {/* title */}
      <header className="flex items-center justify-center flex-col gap-6">
        <h1 className="text-center">Explore Courses</h1>

        {/* search bar */}
        <SearchBar
          placeholder="Find the course that's right for you"
          value={bufferSearch}
          onChange={(e) => setBufferSearch(e.target.value)}
          onClick={() => setSearch(bufferSearch)}
        />
      </header>

      <div className="w-full h-fit grid grid-cols-3 px-[10%] gap-6">
        {publicCourses
          .filter((course: Course) =>
            course.name.toLowerCase().includes(search.toLowerCase())
          )
          .map((course: Course, index: number) => (
            <div key={index}>
              <ExploreCourseCard
                courseId={course._id}
                title={course.name}
                description={course.description ? course.description : ""}
                prerequisites={["typescript"]}
                price={0}
                lessons={0}
                duration={"1 week"}
              />
            </div>
          ))}
      </div>
    </div>
  );
};

export default ExplorePage;
