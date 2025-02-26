"use client";

import ExploreCourseCard from "@/components/CourseCards/ExploreCourseCard";
import SearchBar from "@/components/Inputs/SearchBar";
import { Course } from "@/schema/course";
import api from "@/utils/axiosInstance";
import { AxiosError } from "axios";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

const ExplorePage = () => {
  const [search, setSearch] = useState<string>("");
  const [bufferSearch, setBufferSearch] = useState<string>("");
  const [publicCourses, setPublicCourses] = useState<Course[]>([]);

  useEffect(() => {
    const getPublicCourses = async () => {
      try {
        const response = await api.get("/courses/public");
        setPublicCourses(response.data ? response.data : []);
      } catch (error) {
        const errorMessage =
          error instanceof AxiosError
            ? error.response?.data?.message || error.message
            : "An unexpected error occurred.";
        toast.error(errorMessage);
      }
    };

    getPublicCourses();
  }, []);

  return (
    <div className="pt-[20vh] flex items-center justify-center flex-col gap-24">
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

      {/*TODO: Add Searched Courses Here*/}

      <div className="w-full h-fit grid grid-cols-3 px-[10%] gap-6">
        {publicCourses
          .filter((course: Course) =>
            course.name.toLowerCase().includes(search.toLowerCase())
          )
          .map((course: Course, index: number) => (
            <div key={index}>
              <ExploreCourseCard
                title={course.name}
                description={course.description ? course.description : ""}
                prerequisities={["typescript"]}
                price={0}
                lessons={0}
                duration={""}
              />
            </div>
          ))}
      </div>
    </div>
  );
};

export default ExplorePage;
