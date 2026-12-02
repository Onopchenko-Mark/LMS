"use client";

import { useEffect, useState } from "react";
import { useCourseContext } from "../../../../context/CourseContext";
import Assignment from "@/schema/assignment.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import CourseAssignment from "./components/CourseAssignment";
import AddAssignmentButton from "./components/CreateAssignmentButton";
import EmptyState from "@/components/EmptyState";

const CourseAssignments = () => {
  const { course, role } = useCourseContext();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loadingAssignments, setLoadingAssignments] = useState<boolean>(true);

  useEffect(() => {
    const fetchAssignments = async () => {
      setLoadingAssignments(true);
      try {
        const response = await api.get(`/assignments/${course?._id}`);
        setAssignments(response.data);
      } catch (error) {
        handleAxiosError(error);
      } finally {
        setLoadingAssignments(false);
      }
    };

    if (course) {
      fetchAssignments();
    }
  }, [course]);

  if (loadingAssignments) {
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
          key={index}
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
