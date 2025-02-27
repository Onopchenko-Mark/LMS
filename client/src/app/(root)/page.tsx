"use client";
import SearchBar from "@/components/Inputs/SearchBar";
import FloatingText from "./FloatingText";
import { useState } from "react";
import ExploreCourseCard from "@/components/CourseCards/ExploreCourseCard";
import { useFetchPublicCourses } from "@/hooks/useFetchPublicCourses";
import { Course } from "@/schema/course";

const LandingPage = () => {
  const [search, setSearch] = useState("");
  const [bufferSearch, setBufferSearch] = useState<string>("");
  const publicCourses = useFetchPublicCourses();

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
          onChange={(e) => setBufferSearch(e.target.value)}
          value={bufferSearch}
          onClick={() => setSearch(bufferSearch)}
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

      <div className="pb-[20vh] w-full h-fit grid grid-cols-3 px-[10%] gap-6 pt-24">
        {publicCourses
          .filter((course: Course) =>
            course.name.toLowerCase().includes(search.toLowerCase())
          )
          .map((course: Course, index: number) => (
            <div key={index}>
              <ExploreCourseCard
                title={course.name}
                description={course.description ? course.description : ""}
                prerequisites={["typescript"]}
                price={0}
                lessons={0}
                duration={"1 week"}
                courseId={course._id}
              />
            </div>
          ))}
      </div>
    </>
  );
};

export default LandingPage;
