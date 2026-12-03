"use client";

import Link from "next/link";
import { useCourseContext } from "@/context/CourseContext";
import Assignment from "@/schema/assignment.types";
import useFetch from "@/hooks/useFetch";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import Table from "@/components/Table";
import EmptyState from "@/components/EmptyState";
import LoadError from "@/components/LoadError";
import { dueLabel } from "@/utils/dueDate";

const CourseAssignments = () => {
  const courseId = useCourseContext().course?._id;
  const { data: assignments, failed, retry } = useFetch<Assignment[]>(courseId ? `/assignments/${courseId}` : null);

  if (failed) return <LoadError text="Could not load the assignments." onRetry={retry} />;
  if (!assignments)
    return <LoadingSpinner text="Loading assignments..." className="w-full flex items-center justify-center flex-col gap-4 py-8" />;

  if (!assignments.length)
    return (
      <EmptyState
        art="eggs"
        title="No assignments yet"
        text="Assignments show up here with their due dates once your instructor posts them."
      />
    );

  return (
    <div className="w-full px-8 py-4 rounded-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium">
      <Table
        rows={assignments}
        rowKey={(assignment) => assignment._id}
        columns={[
          {
            header: "Assignment",
            cell: (assignment) => (
              <Link href={`/currentCourses/${courseId}/assignments/${assignment._id}`} className="text-lms-purple-600 hover:underline">
                {assignment.title}
              </Link>
            ),
          },
          { header: "Due", cell: (assignment) => dueLabel(assignment.dueDate) },
          { header: "Weight", cell: (assignment) => `${assignment.weight}%` },
        ]}
      />
    </div>
  );
};

export default CourseAssignments;
