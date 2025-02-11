"use client";
import SearchBar from "@/components/SearchBar";
import FloatingText from "./FloatingText";
import { useState } from "react";

const LandingPage = () => {
  const [search, setSearch] = useState("");
  return (
    <>
      {/* rectangles */}
      {/* <div className="w-full h-full absolute inset-0 overflow-hidden">
      <Rectangle
        className="w-[30vw] h-[80vh] absolute left-[0.81vw] top-[1.3vh]"
        d={"M419 616.577V102.893L0.5 0.636879V686.909L419 616.577Z"}
      />
      <Rectangle
        className="w-[30vw] h-[80vh] absolute right-[1.82vw] top-[13.3vh]"
        d={"M0.5 616.577V102.893L419 0.636879V686.909L0.5 616.577Z"}
      />
    </div> */}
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
    </>
  );
};

export default LandingPage;
