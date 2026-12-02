"use client";
import SearchBar from "@/components/Inputs/SearchBar";
import FloatingText from "./FloatingText";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Terminal, Users } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Course } from "@/schema/course.types";
import Card from "@/components/CourseCards/Card";
import useLoadCourses from "@/hooks/useLoadCourses";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import EmptyState from "@/components/EmptyState";
import LoadError from "@/components/LoadError";

const ROLES = [
  {
    title: "For instructors",
    does: [
      "Create courses and organise them into modules of files, quizzes and coding exercises.",
      "Set assignments with due dates, grade submissions with feedback and release marks when ready.",
      "Keep a weighted gradebook and export it as CSV.",
    ],
  },
  {
    title: "For TAs",
    does: [
      "Grade submissions and release marks in the courses they help with.",
      "Post and edit course announcements.",
    ],
  },
  {
    title: "For students",
    does: [
      "Join public courses, hand in assignments and take multiple-choice quizzes.",
      "Run coding exercises in JavaScript, Python or Java against hidden tests on the server.",
      "Edit the course notes together in real time and see upcoming deadlines on one dashboard.",
    ],
  },
];

const link = "underline underline-offset-2 hover:text-lms-black-600";

const LandingPage = () => {
  const [search, setSearch] = useState("");
  const [bufferSearch, setBufferSearch] = useState<string>("");
  const { courses, loadingCourses, failed, refetch } = useLoadCourses({ coursesType: "public" });
  const { user } = useAuth();
  const router = useRouter();

  // Signed-in users start on their dashboard
  useEffect(() => {
    if (user) router.replace("/dashboard");
  }, [user, router]);

  if (user) return <LoadingSpinner text="Opening your dashboard..." />;

  const shown = courses.filter((course: Course) =>
    course.title.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      {/* Shown instead of the content below by globals.css while a signed-in browser's session is checked */}
      <LoadingSpinner
        text="Opening your dashboard..."
        className="landing-checking w-full h-page items-center justify-center flex-col gap-4"
      />
      <div className="landing-content">
        <div className="relative pt-[20vh] px-4 flex items-center justify-center flex-col gap-6">
          <h1 className="text-center text-5xl font-normal sm:text-8xl">CourseNest</h1>
          <p className="label-sm text-center max-w-xl">
            A learning management system for programming courses. Instructors run
            courses, TAs help with grading, and students hand in work, practise
            code and follow their grades and deadlines.
          </p>
          <FloatingText
            positionStyles="left-[6vw] top-[calc(20vh+1rem)]"
            Icon={Users}
            text="Notes edited live together"
          />
          <FloatingText
            positionStyles="right-[6vw] top-[calc(20vh+6rem)]"
            Icon={Terminal}
            text="Code runs on the server"
          />
        </div>

        <section
          aria-label="What CourseNest does"
          className="grid grid-cols-1 md:grid-cols-3 gap-6 px-gutter pt-16"
        >
          {ROLES.map(({ title, does }) => (
            <div key={title} className="bg-white/40 rounded-xl shadow-small p-6 flex flex-col gap-3">
              <h2 className="text-2xl sm:text-3xl">{title}</h2>
              <ul className="list-disc pl-5 flex flex-col gap-2 text-sm text-lms-black-300">
                {does.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section aria-label="Public courses" className="flex flex-col items-center gap-6 px-4 pt-16">
          <h2 className="text-3xl sm:text-4xl">Public courses</h2>
          <SearchBar
            placeholder={"Find a public course by its title"}
            onChange={(e) => setBufferSearch(e.target.value)}
            value={bufferSearch}
            onClick={() => setSearch(bufferSearch)}
          />
        </section>

        <div className="w-full h-fit grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 px-gutter py-10 gap-6">
          {loadingCourses ? (
            <LoadingSpinner text="Loading courses..." className="col-span-full flex flex-col items-center gap-4" />
          ) : failed ? (
            <LoadError text="Could not load public courses." onRetry={refetch} className="col-span-full max-w-2xl justify-self-center" />
          ) : shown.length ? (
            shown.map((course: Course) => <Card key={course._id} course={course} type="explore" />)
          ) : (
            <EmptyState
              art="nest"
              className="col-span-full max-w-2xl justify-self-center"
              title={courses.length ? `No public courses match "${search}"` : "No public courses yet"}
              text={
                courses.length
                  ? "Try a shorter search or another word from the course title."
                  : "Courses show up here as soon as an instructor publishes one. Sign up to create your own."
              }
            />
          )}
        </div>

        <footer className="px-4 pb-10 flex flex-col items-center gap-2 text-center label-sm">
          <nav aria-label="Footer" className="flex gap-6">
            <Link href="/privacy" className={link}>Privacy</Link>
            <Link href="/login" className={link}>Log in</Link>
            <Link href="/signup" className={link}>Sign up</Link>
          </nav>
          <p>CourseNest is a portfolio project by Mark Onopchenko. It started as a UTSC CSCC01 team project.</p>
        </footer>
      </div>
    </>
  );
};

export default LandingPage;
