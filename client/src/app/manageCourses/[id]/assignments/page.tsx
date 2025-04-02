"use client";

import { useEffect, useState } from "react";
import { useCourseContext } from "../../CourseContext";
import Assignment from "@/schema/assignment.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import CourseAssignment from "./components/CourseAssignment";
import AddAssignmentButton from "./components/CreateAssignmentButton";

const CourseAssignments = () => {
  const { course } = useCourseContext();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loadingAssignments, setLoadingAssignments] = useState<boolean>(true);

  // console.log(course);

  useEffect(() => {
    const fetchAssignments = async () => {
      setLoadingAssignments(true);
      try {
        const response = await api.get(`/assignments/${course?._id}`);
        console.log(response);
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
    <>
      {/* Assignments */}
      {assignments.map((assignment: Assignment, index: number) => (
        <CourseAssignment key={index} assignment={assignment} index={index} />
      ))}

      <AddAssignmentButton />
    </>
  );
};

export default CourseAssignments;
