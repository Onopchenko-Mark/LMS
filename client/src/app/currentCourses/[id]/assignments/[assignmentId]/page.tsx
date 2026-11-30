"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { useCourseContext } from "@/context/CourseContext";
import Assignment from "@/schema/assignment.types";
import File from "@/schema/file.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { dueLabel } from "@/utils/dueDate";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import FileView from "@/components/Files/FileView";
import FileChips from "@/components/Files/FileChips";
import Submission from "./Submission";

const AssignmentPage = () => {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const { course, role } = useCourseContext();
  const courseId = course?._id;
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewing, setViewing] = useState<File | null>(null);

  useEffect(() => {
    if (!courseId) return;
    api
      .get(`/assignments/${courseId}/${assignmentId}`)
      .then(({ data }) => setAssignment(data))
      .catch(handleAxiosError)
      .finally(() => setLoading(false));
  }, [courseId, assignmentId]);

  if (loading)
    return <LoadingSpinner text="Loading assignment..." className="w-full flex items-center justify-center flex-col gap-4 py-8" />;

  return (
    <div className="flex flex-col gap-6 w-full">
      {viewing && <FileView file={viewing} setIsViewing={() => setViewing(null)} />}
      <Link href={`/currentCourses/${courseId}/assignments`} className="flex items-center gap-1 label-sm text-lms-purple-500">
        <ChevronLeft size={18} /> All assignments
      </Link>
      {!assignment || !courseId ? (
        <h3 className="text-lms-purple-500">Couldn&apos;t load this assignment</h3>
      ) : (
        <>
          <section className="w-full flex flex-col gap-4 px-8 py-6 rounded-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium">
            <h3>{assignment.title}</h3>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 label-sm">
              <dt className="font-semibold text-lms-purple-500">Due</dt>
              <dd>{dueLabel(assignment.dueDate)}</dd>
              <dt className="font-semibold text-lms-purple-500">Points</dt>
              <dd>{assignment.total}</dd>
              <dt className="font-semibold text-lms-purple-500">Weight</dt>
              <dd>{assignment.weight}% of the final grade</dd>
            </dl>
            {assignment.description && <p className="label-sm whitespace-pre-wrap">{assignment.description}</p>}
            {!!assignment.files?.length && <FileChips files={assignment.files} onView={setViewing} />}
          </section>
          {role === "student" && <Submission courseId={courseId} assignment={assignment} onView={setViewing} />}
        </>
      )}
    </div>
  );
};

export default AssignmentPage;
