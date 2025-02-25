"use client";

import ExploreCourseCard from "@/components/CourseCards/ExploreCourseCard";
import SearchBar from "@/components/Inputs/SearchBar";
import { useState } from "react";

const ExplorePage = () => {
  const [search, setSearch] = useState<string>("");
  return (
    <div className="pt-[20vh] flex items-center justify-center flex-col gap-24">
      {/* title */}
      <header className="flex items-center justify-center flex-col gap-6">
        <h1 className="text-center">Explore Courses</h1>

        {/* search bar */}
        <SearchBar
          placeholder="Find the course that's right for you"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </header>

      {/*TODO: Add Searched Courses Here*/}

      <div className="w-full h-fit grid grid-cols-3 px-[10%] gap-6">
        <ExploreCourseCard
          title={""}
          description={""}
          prerequisities={["typescript"]}
          price={0}
          lessons={0}
          duration={""}
        />
      </div>
    </div>
  );
};

export default ExplorePage;
