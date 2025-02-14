"use client";
import SearchBar from "@/components/Inputs/SearchBar";
import FloatingText from "./FloatingText";
import { useState } from "react";
import ExploreCourseCard from "@/components/CourseCards/ExploreCourseCard";

const LandingPage = () => {
  const [search, setSearch] = useState("");
  return (
    <>
      <div className="pt-[20vh] flex items-center justify-center flex-col gap-6">
        {/* Title */}
        <h1 className="text-center">
          Redefining Coding
          <br />
          Education
        </h1>
        <div className="label-sm text-center">
          Create and join interactive online coding courses.
          <br />
          Work in teams or solo to solve coding challenges and learn at
          lightning speed
          <br />
          through practice and experience.
        </div>

        <SearchBar
          placeholder={"Find the course that's right for you"}
          onChange={(e) => setSearch(e.target.value)}
          value={search}
        />

        {/* Floating Texts */}
        <FloatingText
          positionStyles="right-[10vw] top-[50vh]"
          icon={"bug"}
          text="Realtime coding collaboration"
        />
        <FloatingText
          positionStyles="left-[10vw] top-[40.8vh]"
          text="Experience-driven learning"
          icon={"lightbulb"}
        />
      </div>

      <div className="w-full h-fit grid grid-cols-3 px-[10%] gap-6 pt-24">
        <ExploreCourseCard />
        <ExploreCourseCard />
        <ExploreCourseCard />
      </div>
    </>
  );
};

export default LandingPage;
