"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import useProtectedPage from "@/hooks/useProtectedPage";
import useDeadlines, { useToGrade } from "@/hooks/useDeadlines";
import useLoadCourses from "@/hooks/useLoadCourses";
import Card from "@/components/CourseCards/Card";
import DeadlineList, { ToGradeList } from "@/components/DeadlineList";
import { emptyLink, NestArt } from "@/components/EmptyState";
import LinkButton from "@/components/Buttons/LinkButton";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import LoadError from "@/components/LoadError";

const ROLES = { student: "Student", ta: "TA", instructor: "Instructor" };
const spinner = "w-full flex items-center justify-center flex-col gap-4 py-8";

type PanelProps<T> = {
  title: string;
  hint: string;
  what: string; // "Could not load <what>.", "Loading <what>..."
  data: T | null;
  failed: boolean;
  retry: () => void;
  compact?: boolean;
  children: (data: T) => React.ReactNode;
};

// A section of the main column: its heading, what it holds, and its data once loaded.
const Panel = <T,>({ title, hint, what, data, failed, retry, compact, children }: PanelProps<T>) => (
  <section className="flex min-w-0 flex-col gap-4">
    <div>
      <h3 className="text-lms-purple-600">{title}</h3>
      <p className="label-sm">{hint}</p>
    </div>
    {data ? (
      children(data)
    ) : failed ? (
      <LoadError compact={compact} text={`Could not load ${what}.`} onRetry={retry} />
    ) : (
      <LoadingSpinner text={`Loading ${what}...`} className={spinner} />
    )}
  </section>
);

// The signed-in home: upcoming deadlines across the courses the user takes and, for the courses
// they teach or assist in, the work waiting for a mark and what is due next; then all their
// courses. With no courses yet it is a way in instead: where to find one, and a few to join.
const Dashboard = ({ username }: { username: string }) => {
  const { deadlines, failed: deadlinesFailed, retry } = useDeadlines();
  const { toGrade, failed: toGradeFailed, retry: retryToGrade } = useToGrade();
  const enrolled = useLoadCourses({ coursesType: "enrolled" });
  const managing = useLoadCourses({ coursesType: "managing" });
  const loading = enrolled.loadingCourses || managing.loadingCourses;
  const courses = [...enrolled.courses.map((c) => ({ ...c, role: "student" as const })), ...managing.courses];
  const failed = enrolled.failed || managing.failed;
  const isNew = !loading && !failed && !courses.length;
  const teaching = managing.courses.length > 0;
  const learning = !teaching || enrolled.courses.length > 0;
  const own = (student: boolean) => deadlines && deadlines.filter((d) => (d.role === "student") === student);

  return (
    <div className="p-page flex flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h2>Dashboard</h2>
        <p className="label-sm break-words">{isNew ? `Welcome, ${username}` : `Welcome back, ${username}`}</p>
      </header>
      {isNew ? (
        <GetStarted />
      ) : (
        <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[2fr_1fr]">
          <div className="flex min-w-0 flex-col gap-10">
            {loading ? (
              <LoadingSpinner text="Loading deadlines..." className={spinner} />
            ) : (
              <>
                {learning && (
                  <Panel
                    title="Upcoming"
                    hint="Due in the next 14 days, plus anything from the last week you have not handed in"
                    what="deadlines"
                    data={own(true)}
                    failed={deadlinesFailed}
                    retry={retry}
                    compact={teaching}
                  >
                    {(list) => (
                      <DeadlineList
                        deadlines={list}
                        showCourse
                        emptyArt={teaching ? undefined : "bird"}
                        empty="Nothing due in the next 14 days"
                        emptyHint="Assignments and quizzes from the courses you take show up here as their due dates get close."
                      />
                    )}
                  </Panel>
                )}
                {teaching && (
                  <>
                    <Panel
                      title="To grade"
                      hint="Submissions waiting for a mark in the courses you teach, newest due date first"
                      what="submissions to grade"
                      data={toGrade}
                      failed={toGradeFailed}
                      retry={retryToGrade}
                      compact
                    >
                      {(items) => (
                        <ToGradeList
                          items={items}
                          showCourse
                          empty="Nothing to grade"
                          emptyHint="Work your students hand in shows up here until it has a mark."
                        />
                      )}
                    </Panel>
                    <Panel
                      title="Teaching"
                      hint="Due in the next 14 days in the courses you teach"
                      what="deadlines"
                      data={own(false)}
                      failed={deadlinesFailed}
                      retry={retry}
                      compact
                    >
                      {(list) => (
                        <DeadlineList
                          deadlines={list}
                          showCourse
                          empty="Nothing due in the next 14 days"
                          emptyHint="Assignments and quizzes in the courses you teach show up here as their due dates get close."
                        />
                      )}
                    </Panel>
                  </>
                )}
              </>
            )}
          </div>
          <section className="flex min-w-0 flex-col gap-4">
            <h3 className="text-lms-purple-600">Your courses</h3>
            {loading ? (
              <LoadingSpinner text="Loading courses..." className={spinner} />
            ) : failed ? (
              <LoadError
                compact
                text="Could not load your courses."
                onRetry={() => {
                  if (enrolled.failed) enrolled.refetch();
                  if (managing.failed) managing.refetch();
                }}
              />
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
                  <Link
                    href="/exploreCourses"
                    className="flex items-center gap-2 rounded-lg border-2 border-dashed border-lms-purple-500/25 px-4 py-3 font-inter font-medium tracking-wide text-lms-purple-600 transition-colors hover:border-lms-purple-500/60 hover:bg-white/60"
                  >
                    <Plus size={18} className="shrink-0" />
                    Find another course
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

// No courses yet: the two ways to get one, then up to three public courses to join right here.
const GetStarted = () => {
  const { courses } = useLoadCourses({ coursesType: "public" });
  const open = courses.slice(0, 3);

  return (
    <>
      <section className="flex flex-col items-center gap-x-12 gap-y-6 rounded-2xl border-2 border-dashed border-lms-purple-500/25 bg-white/40 px-6 py-10 text-center md:flex-row md:px-12 md:text-left">
        <NestArt art="nest" width={220} />
        <div className="flex max-w-xl flex-col items-center gap-3 md:items-start">
          <h3 className="text-xl sm:text-2xl">You are not in any courses yet</h3>
          <p className="font-inter tracking-wide text-lms-black-200">
            Join a course to follow its modules, deadlines and grades from this page, or create your own and teach it.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 pt-3">
            <LinkButton text="Explore courses" href="/exploreCourses" />
            <Link href="/createCourse" className={emptyLink}>
              Create a course
            </Link>
          </div>
        </div>
      </section>
      {open.length > 0 && (
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h3 className="text-lms-purple-600">Open to join</h3>
            {courses.length > open.length && (
              <Link href="/exploreCourses" className={emptyLink}>
                See all {courses.length} courses
              </Link>
            )}
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {open.map((course) => (
              <Card key={course._id} type="explore" course={course} />
            ))}
          </div>
        </section>
      )}
    </>
  );
};

export default function DashboardPage() {
  const checkAuthorized = useProtectedPage();
  const { user } = useAuth();
  return checkAuthorized ?? (user && <Dashboard username={user.username} />);
}
