"use client";

import SearchBar from "@/components/SearchBar";
import { useState } from "react";

const ExplorePage = () => {
  const [search, setSearch] = useState<string>("");
  return (
    <div className="pt-[20vh] flex items-center justify-center flex-col gap-6">
      {/* title */}
      <h1 className="text-center">Explore Courses</h1>

      {/* search bar */}
      <SearchBar placeholder="Find the course that's right for you" value={search} onChange={(e) => setSearch(e.target.value)}/>

      {/*TODO: Add Searched Courses Here*/}
    </div>
  );
};

export default ExplorePage;
