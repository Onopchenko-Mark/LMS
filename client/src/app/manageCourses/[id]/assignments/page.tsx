"use client";

import { useEffect, useState } from "react";
import { useCourseContext } from "@/context/CourseContext";
import Assignment from "@/schema/assignment.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import CourseAssignment from "./components/CourseAssignment";
import AddAssignmentButton from "./components/CreateAssignmentButton";
import EmptyState from "@/components/EmptyState";
import LoadError from "@/components/LoadError";

const CourseAssignments = () => {
  const { course, role } = useCourseContext();
  // null until the first load; a reload after an edit replaces the list in place
  const [assignments, setAssignments] = useState<Assignment[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // Reloads when the course does: edits refresh the course, and assignments are not part of it
  useEffect(() => {
    if (!course) return;
    let ignore = false;
    api
      .get(`/assignments/${course._id}`)
      .then(({ data }) => {
        if (ignore) return;
        setAssignments(data);
        setFailed(false);
      })
      .catch((error) => {
        if (ignore) return;
        handleAxiosError(error);
        setFailed(true); // a list loaded earlier stays shown
      });
    return () => {
      ignore = true;
    };
  }, [course, attempt]);

  if (failed && !assignments)
    return (
      <LoadError
        text="Could not load the assignments."
        onRetry={() => {
          setFailed(false);
          setAttempt((n) => n + 1);
        }}
      />
    );

  if (!assignments) {
    return (
      <LoadingSpinner
        text={"Loading assignments ..."}
        className="w-full flex items-center justify-center flex-col gap-4 py-8"
      />
    );
  }

  return (
    <div className="flex w-full flex-col gap-4 items-start">
      {role === "instructor" && <AddAssignmentButton />}
      {/* Assignments */}
      {assignments.map((assignment: Assignment, index: number) => (
        <CourseAssignment
          key={assignment._id}
          assignment={assignment}
          index={index + 1}
        />
      ))}
      {!assignments.length && (
        <EmptyState
          art="eggs"
          title="No assignments yet"
          text={
            role === "instructor"
              ? "Assignments collect file submissions by a due date and count toward the grade by their weight. Select New Assignment to add the first one."
              : "The instructor has not added any assignments to this course."
          }
        />
      )}
    </div>
  );
};

export default CourseAssignments;
