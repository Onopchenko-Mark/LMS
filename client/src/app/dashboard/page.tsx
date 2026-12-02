"use client";

import Link from "next/link";
import { Compass, Plus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import useProtectedPage from "@/hooks/useProtectedPage";
import useDeadlines from "@/hooks/useDeadlines";
import useLoadCourses from "@/hooks/useLoadCourses";
import DeadlineList from "@/components/DeadlineList";
import { EmptyNest } from "@/components/EmptyState";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";

const ROLES = { student: "Student", ta: "TA", instructor: "Instructor" };
const spinner = "w-full flex items-center justify-center flex-col gap-4 py-8";
const tint = "bg-[#e6e8f5]";
// Outline for invitations to add something
const dashed = "border-2 border-dashed border-lms-purple-500";

// The signed-in home: upcoming deadlines across the courses the user takes, and all their courses.
const Dashboard = ({ username }: { username: string }) => {
  const deadlines = useDeadlines();
  const enrolled = useLoadCourses({ coursesType: "enrolled" });
  const managing = useLoadCourses({ coursesType: "managing" });
  const loading = enrolled.loadingCourses || managing.loadingCourses;
  // Deadlines only come from courses taken as a student
  const takes = enrolled.courses.length > 0;
  const more = takes
    ? { href: "/exploreCourses", text: "Join another course" }
    : { href: "/createCourse", text: "Create a course" };
  const courses = [...enrolled.courses.map((c) => ({ ...c, role: "student" as const })), ...managing.courses];

  return (
    <div className="p-page flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h2>Dashboard</h2>
        <p className="label-sm break-words">Welcome back, {username}</p>
      </header>
      {!loading && !courses.length ? (
        <GetStarted />
      ) : (
        <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[2fr_1fr]">
          <section className="flex min-w-0 flex-col gap-4">
            <div>
              <h3 className="text-lms-purple-600">Upcoming</h3>
              {takes && (
                <p className="label-sm">Due in the next 14 days, plus anything from the last week you have not handed in</p>
              )}
            </div>
            {!deadlines || loading ? (
              <LoadingSpinner text="Loading deadlines..." className={spinner} />
            ) : deadlines.length ? (
              <DeadlineList deadlines={deadlines} empty="" showCourse />
            ) : takes ? (
              <CaughtUp />
            ) : (
              <div className={`${dashed} flex flex-col items-start gap-3 rounded-xl p-5 sm:flex-row sm:items-center`}>
                <Compass className="shrink-0 text-lms-purple-600" aria-hidden="true" />
                <p className="label-sm">
                  Assignments and quizzes from courses you take as a student show up here.{" "}
                  <Link href="/exploreCourses" className="text-lms-purple-600 hover:underline">
                    Find a course to join
                  </Link>
                </p>
              </div>
            )}
          </section>
          <section className="flex min-w-0 flex-col gap-4">
            <h3 className="text-lms-purple-600">Your courses</h3>
            {loading ? (
              <LoadingSpinner text="Loading courses..." className={spinner} />
            ) : (
              <ul className="flex flex-col gap-2">
                {courses.map((c) => (
                  <li key={c._id}>
                    <Link
                      href={`/${c.role === "student" ? "currentCourses" : "manageCourses"}/${c._id}/modules`}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white px-4 py-3 shadow-small hover:shadow-medium"
                    >
                      <span className="label min-w-0 break-words">{c.title}</span>
                      <span className="label-sm shrink-0">{c.role && ROLES[c.role]}</span>
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href={more.href} className={`${dashed} label flex items-center gap-2 rounded-lg px-4 py-2.5 text-lms-purple-600 hover:bg-white`}>
                    <Plus size={18} aria-hidden="true" />
                    {more.text}
                  </Link>
                </li>
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

// Nothing due: the 14-day window itself, empty, with today marked
const CaughtUp = () => {
  const now = new Date();
  const days = Array.from({ length: 14 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
  return (
    <div className="flex flex-col gap-5 rounded-xl bg-white p-5 shadow-small sm:p-6">
      <div className="flex flex-col gap-1">
        <p className="label-bold">All caught up</p>
        <p className="label-sm">Nothing is due in the next two weeks. New assignments and quizzes appear here as they come up.</p>
      </div>
      <ol className="grid grid-cols-7 gap-1.5 sm:grid-cols-[repeat(14,minmax(0,1fr))]" aria-label="Nothing due in the next 14 days">
        {days.map((d, i) => {
          const weekend = d.getDay() === 0 || d.getDay() === 6;
          const look = i === 0 ? "bg-lms-purple-600 text-white" : weekend ? "bg-[#f4f5fa] text-lms-black-100" : `${tint} text-lms-black-300`;
          return (
            <li key={i} className={`flex flex-col items-center gap-0.5 rounded-md py-2 ${look}`}>
              <span className="text-[11px] font-medium">{i === 0 ? "Today" : d.toLocaleDateString(undefined, { weekday: "short" })}</span>
              <span className="text-sm font-semibold tabular-nums">{d.getDate()}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

const PATHS = [
  { href: "/exploreCourses", Icon: Compass, title: "Join a course", text: "Browse public courses and enrol in one that fits." },
  { href: "/createCourse", Icon: Plus, title: "Create a course", text: "Set up modules, assignments and quizzes for your students." },
];

// A new user with no courses: the two ways in, instead of two empty columns
const GetStarted = () => (
  <section className="flex flex-col items-start gap-8 md:flex-row md:items-center md:gap-12">
    <EmptyNest className="h-auto w-44 shrink-0 md:w-60" />
    <div className="flex max-w-2xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h3>Start with a course</h3>
        <p className="label text-lms-black-200">Courses you join or create live here, along with everything due in them.</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2">
        {PATHS.map(({ href, Icon, title, text }) => (
          <li key={href}>
            <Link href={href} className="flex h-full items-start gap-4 rounded-xl bg-white p-5 shadow-small hover:shadow-medium">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${tint} text-lms-purple-600`}>
                <Icon size={20} aria-hidden="true" />
              </span>
              <span className="flex flex-col gap-1">
                <span className="label-bold">{title}</span>
                <span className="label-sm">{text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

export default function DashboardPage() {
  const checkAuthorized = useProtectedPage();
  const { user } = useAuth();
  return checkAuthorized ?? (user && <Dashboard username={user.username} />);
}
