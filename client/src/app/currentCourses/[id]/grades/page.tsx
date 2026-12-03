"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCourseContext } from "@/context/CourseContext";
import type { GradedItem, MyGrades } from "@/schema/gradebook.types";
import api from "@/utils/axiosInstance";
import { formatMark, formatPercent, formatPoints, needsQuizTag, statusLabel } from "@/utils/gradebook";
import handleAxiosError from "@/utils/handleAxiosError";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import Table from "@/components/Table";
import EmptyState from "@/components/EmptyState";
import LoadError from "@/components/LoadError";

const Figure = ({ label, value, about }: { label: string; value: string; about: string }) => (
  <div className="flex flex-col gap-1">
    <span className="label-sm">{label}</span>
    <span className="text-3xl font-medium text-lms-purple-600">{value}</span>
    <span className="label-sm">{about}</span>
  </div>
);

// A student's own grades: released marks only, with both totals.
const MyGradesPage = () => {
  const courseId = useCourseContext().course?._id;
  const [grades, setGrades] = useState<MyGrades | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!courseId) return;
    let ignore = false;
    setGrades(null);
    setFailed(false);
    api
      .get<MyGrades>(`/courses/${courseId}/grades/me`)
      .then(({ data }) => !ignore && setGrades(data))
      .catch((error) => {
        if (ignore) return;
        handleAxiosError(error);
        setFailed(true);
      });
    return () => {
      ignore = true;
    };
  }, [courseId, attempt]);

  if (failed) return <LoadError text="Could not load your grades." onRetry={() => setAttempt((n) => n + 1)} />;
  if (!grades)
    return <LoadingSpinner text="Loading grades..." className="w-full flex items-center justify-center flex-col gap-4 py-8" />;

  if (!grades.items.length)
    return (
      <EmptyState
        art="eggs"
        title="No graded work yet"
        text="Your marks and feedback show up here once an assignment or quiz is graded and your instructor releases it."
      />
    );

  const href = ({ kind, _id }: GradedItem) => `/currentCourses/${courseId}/${kind === "quiz" ? "quizzes" : "assignments"}/${_id}`;
  return (
    <div className="w-full flex flex-col gap-6 px-8 py-6 rounded-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium">
      <div className="grid sm:grid-cols-2 gap-8">
        <Figure
          label="Current grade"
          value={formatPercent(grades.totals.currentGrade)}
          about="Your weighted average over the work graded and released so far."
        />
        <Figure
          label="Final so far"
          value={formatPoints(grades.totals.finalSoFar)}
          about="Points earned toward the final grade; work not yet graded or released counts as 0."
        />
      </div>
      <Table
        rows={grades.items}
        rowKey={(item) => item._id}
        columns={[
          {
            header: "Item",
            cell: (item) => (
              <Link href={href(item)} className="text-lms-purple-600 hover:underline">
                {item.title}
                {needsQuizTag(item) && <span className="label-sm text-lms-purple-500"> (quiz)</span>}
              </Link>
            ),
          },
          { header: "Weight", cell: (item) => `${item.weight}%` },
          {
            header: "Status",
            cell: (item) => (
              <span className={item.status === "missing" ? "text-red-500" : ""}>
                {statusLabel(item.status)}
                {item.late && <span className="label-sm text-red-500"> (late)</span>}
              </span>
            ),
          },
          { header: "Mark", className: "whitespace-nowrap", cell: (item) => (item.mark === null ? "-" : formatMark(item.mark, item.total)) },
          {
            header: "Feedback",
            cell: (item) =>
              item.feedback ? (
                <Link href={href(item)} className="text-lms-purple-600 hover:underline">
                  View feedback
                </Link>
              ) : (
                "-"
              ),
          },
        ]}
      />
    </div>
  );
};

export default MyGradesPage;
