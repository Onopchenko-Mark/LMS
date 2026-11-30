"use client";
import SearchBar from "@/components/Inputs/SearchBar";
import FloatingText from "./FloatingText";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Course } from "@/schema/course.types";
import Card from "@/components/CourseCards/Card";
import useLoadCourses from "@/hooks/useLoadCourses";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";

const LandingPage = () => {
  const [search, setSearch] = useState("");
  const [bufferSearch, setBufferSearch] = useState<string>("");
  const { courses, loadingCourses } = useLoadCourses({ coursesType: "public" });
  const { user } = useAuth();
  const router = useRouter();

  // Signed-in users start on their dashboard
  useEffect(() => {
    if (user) router.replace("/dashboard");
  }, [user, router]);

  if (user) return <LoadingSpinner text="Opening your dashboard..." />;
  // TODO: replace with skeleton loading
  if (loadingCourses) return <LoadingSpinner text="Loading courses..." />;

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

      <div className="w-full h-fit grid lg:grid-cols-3 md:grid-cols-2 sm:grid-cols-1 p-page gap-6">
        {courses.length ? (
          courses
            .filter((course: Course) =>
              course.title.toLowerCase().includes(search.toLowerCase())
            )
            .map((course: Course, index: number) => (
              <div key={index}>
                <Card course={course} type="explore" />
              </div>
            ))
        ) : (
          <>
            {/* Fill the first grid column */}
            <div className=""></div>
            {/* No courses message */}
            <div className="label-sm text-center">
              No courses posted just yet...
              <br />
              Be the first one!
            </div>
          </>
        )}
      </div>
    </>
  );
};

export default LandingPage;
