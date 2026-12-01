"use client";

import Card from "@/components/CourseCards/Card";
import SearchBar from "@/components/Inputs/SearchBar";
import { Course } from "@/schema/course.types";
import { useState } from "react";
import useLoadCourses from "@/hooks/useLoadCourses";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import Button from "@/components/Buttons/Button";
import LinkButton from "@/components/Buttons/LinkButton";
import Link from "next/link";

const ExplorePage = () => {
  const [search, setSearch] = useState<string>("");
  const [bufferSearch, setBufferSearch] = useState<string>("");
  const { courses, loadingCourses } = useLoadCourses({ coursesType: "public" });

  // TODO: replace with skeleton loading
  if (loadingCourses) return <LoadingSpinner text="Loading courses..." />;

  const all = Array.isArray(courses) ? courses : [];
  const shown = all.filter((course: Course) => course.title.toLowerCase().includes(search.toLowerCase()));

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

      {!all.length ? (
        <EmptyState
          title="No courses to join yet"
          text="Public courses show up here as soon as their instructor publishes them. You can also start your own."
        >
          <LinkButton text="Create a course" href="/createCourse" />
          <Link href="/currentCourses" className="label text-lms-purple-600 underline-offset-4 hover:underline">
            See my enrollments
          </Link>
        </EmptyState>
      ) : !shown.length ? (
        <EmptyState title={`No courses match "${search}"`} text="Try a shorter search or another word from the course title.">
          <Button
            text="Clear search"
            appearance="hollow"
            onClick={() => {
              setSearch("");
              setBufferSearch("");
            }}
          />
        </EmptyState>
      ) : (
        <div className="w-full h-fit grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 px-[10%] gap-6">
          {shown.map((course: Course) => (
            <div key={course._id}>
              <Card type="explore" course={course} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ExplorePage;

const EmptyState = ({ title, text, children }: { title: string; text: string; children: React.ReactNode }) => (
  <section className="flex max-w-md flex-col items-center gap-6 px-4 text-center">
    <EmptyNest />
    <div className="flex flex-col gap-2">
      <h3>{title}</h3>
      <p className="label text-lms-black-200">{text}</p>
    </div>
    <div className="flex flex-wrap items-center justify-center gap-6">{children}</div>
  </section>
);

// An empty nest, for CourseNest with nothing in it
const EmptyNest = () => (
  <svg viewBox="0 0 160 110" width="160" height="110" aria-hidden="true" fill="none" strokeLinecap="round">
    <ellipse cx="80" cy="100" rx="56" ry="5" fill="var(--purple-500)" opacity="0.12" />
    <path d="M20 50 Q 24 94 80 94 Q 136 94 140 50 Z" fill="#dfe3f2" />
    <ellipse cx="80" cy="50" rx="60" ry="14" fill="#c9cee6" />
    <ellipse cx="80" cy="53" rx="46" ry="8" fill="#b3b9dc" />
    <g stroke="var(--purple-500)" strokeWidth="2" opacity="0.55">
      <path d="M25 63 Q 80 86 135 63" />
      <path d="M33 76 Q 80 95 127 76" />
    </g>
    <g stroke="var(--black-200)" strokeWidth="2" opacity="0.45">
      <path d="M30 58 L 48 84" />
      <path d="M60 66 L 72 92" />
      <path d="M102 66 L 92 92" />
      <path d="M130 58 L 112 84" />
    </g>
    <ellipse cx="80" cy="50" rx="60" ry="14" stroke="var(--purple-600)" strokeWidth="2" />
    <g stroke="var(--black-200)" strokeWidth="2">
      <path d="M21 46 L 8 39" />
      <path d="M139 47 L 152 41" />
      <path d="M116 37 L 123 27" />
    </g>
  </svg>
);
