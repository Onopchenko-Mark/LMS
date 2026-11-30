"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import useProtectedPage from "@/hooks/useProtectedPage";
import useDeadlines from "@/hooks/useDeadlines";
import useLoadCourses from "@/hooks/useLoadCourses";
import DeadlineList from "@/components/DeadlineList";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";

const ROLES = { student: "Student", ta: "TA", instructor: "Instructor" };
const spinner = "w-full flex items-center justify-center flex-col gap-4 py-8";

// The signed-in home: upcoming deadlines across the courses the user takes, and all their courses.
const Dashboard = ({ username }: { username: string }) => {
  const deadlines = useDeadlines();
  const enrolled = useLoadCourses({ coursesType: "enrolled" });
  const managing = useLoadCourses({ coursesType: "managing" });
  const courses = [...enrolled.courses.map((c) => ({ ...c, role: "student" as const })), ...managing.courses];

  return (
    <div className="p-page flex flex-col gap-12">
      {/* On phones the main navigation overlays the top right corner, so the heading starts below it */}
      <header className="mt-16 flex flex-col gap-2 md:mt-0">
        <h2 className="text-4xl md:text-6xl">Dashboard</h2>
        <p className="label-sm break-words">Welcome back, {username}</p>
      </header>
      <div className="grid gap-12 lg:grid-cols-[2fr_1fr]">
        <section className="flex min-w-0 flex-col gap-4">
          <div>
            <h3 className="text-lms-purple-600">Upcoming</h3>
            <p className="label-sm">Due in the next 14 days, plus anything from the last week you have not handed in</p>
          </div>
          {deadlines ? (
            <DeadlineList deadlines={deadlines} empty="Nothing due in the next 14 days" showCourse />
          ) : (
            <LoadingSpinner text="Loading deadlines..." className={spinner} />
          )}
        </section>
        <section className="flex min-w-0 flex-col gap-4">
          <h3 className="text-lms-purple-600">Your courses</h3>
          {enrolled.loadingCourses || managing.loadingCourses ? (
            <LoadingSpinner text="Loading courses..." className={spinner} />
          ) : courses.length ? (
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
            </ul>
          ) : (
            <p className="label-sm">
              No courses yet.{" "}
              <Link href="/exploreCourses" className="text-lms-purple-600 hover:underline">
                Find one to join
              </Link>
            </p>
          )}
        </section>
      </div>
    </div>
  );
};

export default function DashboardPage() {
  const checkAuthorized = useProtectedPage();
  const { user } = useAuth();
  return checkAuthorized ?? (user && <Dashboard username={user.username} />);
}
