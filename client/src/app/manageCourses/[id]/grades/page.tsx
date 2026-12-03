"use client";

import { useEffect, useState } from "react";
import { useCourseContext } from "@/context/CourseContext";
import { serverUrl } from "@/constants/server_urls";
import type { Gradebook, GradebookRow, GradeCell, GradeTotals } from "@/schema/gradebook.types";
import api from "@/utils/axiosInstance";
import { formatMark, formatPercent, formatPoints, needsQuizTag, statusLabel } from "@/utils/gradebook";
import handleAxiosError from "@/utils/handleAxiosError";
import LinkButton from "@/components/Buttons/LinkButton";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import Table, { Column } from "@/components/Table";
import WeightChart from "./WeightChart";
import EmptyState from "@/components/EmptyState";
import LoadError from "@/components/LoadError";

const Mark = ({ cell, total }: { cell: GradeCell; total: number }) => (
  <span className="flex gap-2 items-baseline whitespace-nowrap">
    {cell.status === "graded" ? formatMark(cell.mark ?? 0, total) : (
      <span className={cell.status === "missing" ? "text-red-500" : "text-lms-black-100"}>{statusLabel(cell.status, true)}</span>
    )}
    {cell.late && <span className="label-sm text-red-500">Late</span>}
  </span>
);

// A total over every mark, and what the student sees (released marks only) when that differs.
const Total = ({ row, format, pick }: { row: GradebookRow; format: (value: number) => string; pick: keyof GradeTotals }) => {
  const [all, seen] = [row.totals[pick], row.studentTotals[pick]];
  const show = (value: number | null) => (value === null ? "-" : format(value));
  return (
    <div className="whitespace-nowrap">
      {show(all)}
      {all !== seen && <div className="label-sm">Student sees {show(seen)}</div>}
    </div>
  );
};

// Staff (instructor and TAs): every enrolled student's marks per graded item, with both totals;
// former students with work follow, marked withdrawn.
const GradebookPage = () => {
  const courseId = useCourseContext().course?._id;
  const [book, setBook] = useState<Gradebook | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!courseId) return;
    let ignore = false;
    setBook(null);
    setFailed(false);
    api
      .get<Gradebook>(`/courses/${courseId}/gradebook`)
      .then(({ data }) => !ignore && setBook(data))
      .catch((error) => {
        if (ignore) return;
        handleAxiosError(error);
        setFailed(true);
      });
    return () => {
      ignore = true;
    };
  }, [courseId, attempt]);

  if (failed) return <LoadError text="Could not load the gradebook." onRetry={() => setAttempt((n) => n + 1)} />;
  if (!book)
    return <LoadingSpinner text="Loading gradebook..." className="w-full flex items-center justify-center flex-col gap-4 py-8" />;

  if (!book.items.length && !book.students.length)
    return (
      <EmptyState
        art="eggs"
        title="Nothing to grade yet"
        text="The gradebook fills in once the course has students and at least one assignment or quiz. Each graded item becomes a column, each student a row."
      />
    );

  // The totals come right after the name, so they stay in view while the items scroll sideways.
  const columns: Column<GradebookRow>[] = [
    {
      header: "Student",
      // Stays in view while the marks scroll sideways under it
      className: "sticky left-0 z-10 bg-lms-white shadow-[6px_0_6px_-6px_rgba(104,112,192,0.5)]",
      cell: (row) => (
        <span title={row.email} className="whitespace-nowrap">
          {row.username}
          {row.withdrawn && <span className="label-sm text-lms-black-100"> (withdrawn)</span>}
        </span>
      ),
    },
    { header: "Current grade", className: "whitespace-nowrap", cell: (row) => <Total row={row} pick="currentGrade" format={formatPercent} /> },
    { header: "Final so far", className: "whitespace-nowrap", cell: (row) => <Total row={row} pick="finalSoFar" format={formatPoints} /> },
    ...book.items.map((item, k) => ({
      key: item._id,
      header: needsQuizTag(item) ? `Quiz: ${item.title}` : item.title,
      sub: `${item.weight}%${item.released ? "" : ", not released"}`,
      className: "min-w-36",
      cell: (row: GradebookRow) => <Mark cell={row.cells[k]} total={item.total} />,
    })),
  ];

  return (
    <div className="w-full min-w-0 flex flex-col gap-8">
      <section className="min-w-0 w-full flex flex-col gap-4 px-4 sm:px-6 py-6 rounded-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium">
        <div className="flex flex-col items-start sm:flex-row sm:justify-between sm:items-center gap-4">
          <p className="label-sm">
            Current grade: the weighted average of the graded items. Final so far: points out of 100, with missing and
            ungraded work counted as 0. Items with weight 0 do not count.
          </p>
          <LinkButton className="shrink-0 whitespace-nowrap" text="Download CSV" href={`${serverUrl}/api/courses/${courseId}/gradebook?format=csv`} />
        </div>
        <Table columns={columns} rows={book.students} rowKey={(row) => row._id} empty="No students are enrolled yet"
          emptyHint="Each student gets a row here, with a mark for every assignment and quiz." />
      </section>
      {book.items.length > 0 && <WeightChart items={book.items} />}
    </div>
  );
};

export default GradebookPage;
