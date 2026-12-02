"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { useCourseContext } from "@/context/CourseContext";
import Assignment from "@/schema/assignment.types";
import StoredFile from "@/schema/file.types";
import Grade from "@/schema/grade.types";
import api from "@/utils/axiosInstance";
import { dueLabel, isPastDue, formatDateTime as when } from "@/utils/dueDate";
import { isGraded, SubmissionRow, submissionRows, submitted } from "@/utils/grading";
import { isStaff } from "@/utils/courseRole";
import handleAxiosError from "@/utils/handleAxiosError";
import FileChips from "@/components/Files/FileChips";
import FileView from "@/components/Files/FileView";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import ProgressBar from "@/components/ProgressBar";
import ReleaseControl from "@/components/ReleaseControl";
import Table, { Column } from "@/components/Table";
import GradeModal from "./GradeModal";

// Staff (instructor and TAs): every enrolled student's submission to one assignment, grading, and
// releasing the marks and feedback to students.
const SubmissionsPage = () => {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const { course, role } = useCourseContext();
  const courseId = course?._id;
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [submissions, setSubmissions] = useState<Grade[]>([]);
  const [loading, setLoading] = useState(true);
  const [grading, setGrading] = useState<SubmissionRow | null>(null);
  const [viewing, setViewing] = useState<StoredFile | null>(null);
  const staff = isStaff(role);

  useEffect(() => {
    if (!courseId || !staff) return;
    const base = `/assignments/${courseId}/${assignmentId}`;
    Promise.all([api.get<Assignment>(base), api.get<Grade[]>(`/assignments/grades/${courseId}/${assignmentId}`)])
      .then(([one, list]) => {
        setAssignment(one.data);
        setSubmissions(list.data);
      })
      .catch(handleAxiosError)
      .finally(() => setLoading(false));
  }, [courseId, assignmentId, staff]);

  if (!staff) return <h3 className="text-lms-purple-500">Only course staff can see submissions</h3>;
  if (loading)
    return <LoadingSpinner text="Loading submissions..." className="w-full flex items-center justify-center flex-col gap-4 py-8" />;
  if (!assignment || !courseId) return <h3 className="text-lms-purple-500">Couldn&apos;t load this assignment</h3>;

  const rows = submissionRows(course?.students ?? [], submissions);
  const graded = rows.filter((row) => isGraded(row.submission)).length;
  const { released, title } = assignment;
  const saved = (grade: Grade) => setSubmissions((list) => [...list.filter(({ _id }) => _id !== grade._id), grade]);
  const columns: Column<SubmissionRow>[] = [
    { header: "Student", cell: ({ student }) => <span title={student.email}>{student.username}</span> },
    {
      header: "Submitted",
      cell: ({ submission }) => {
        const work = submitted(submission);
        if (work) return when(work.submissionDate);
        return isPastDue(assignment.dueDate) ? <span className="text-red-500">Missing</span> : "Not yet";
      },
    },
    { header: "Late", cell: ({ submission }) => (submitted(submission)?.late ? <span className="text-red-500">Late</span> : "") },
    {
      header: "Files",
      cell: ({ submission }) => (submission?.submissionFiles.length ? <FileChips files={submission.submissionFiles} onView={setViewing} /> : ""),
    },
    { header: "Mark", cell: ({ submission }) => (submission && isGraded(submission) ? `${submission.mark} / ${assignment.total}` : "Ungraded") },
    {
      header: "",
      cell: (row) => (
        <button type="button" className="label-sm text-lms-purple-500 button-hover-effect" onClick={() => setGrading(row)}>
          {isGraded(row.submission) ? "Edit grade" : "Grade"}
        </button>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6 w-full">
      {viewing && <FileView file={viewing} setIsViewing={() => setViewing(null)} />}
      {grading && (
        <GradeModal courseId={courseId} assignment={assignment} row={grading} onClose={() => setGrading(null)} onSaved={saved} onView={setViewing} />
      )}
      <Link href={`/manageCourses/${courseId}/assignments`} className="flex items-center gap-1 label-sm text-lms-purple-500">
        <ChevronLeft size={18} /> All assignments
      </Link>
      <section className="w-full flex flex-col gap-4 px-8 py-6 rounded-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium">
        <div className="flex justify-between items-baseline gap-4">
          <h3>{title}</h3>
          <span className="label-sm text-lms-black-300">{dueLabel(assignment.dueDate)}</span>
        </div>
        <ReleaseControl<Assignment>
          url={`/assignments/${courseId}/${assignmentId}/release`}
          released={released}
          onChange={setAssignment}
          status={released ? "Students can see their marks and feedback." : "Marks and feedback are hidden from students until you release them."}
          confirm={
            released
              ? `Students will no longer see their marks and feedback for ${title}.`
              : `Every student will see their mark and feedback for ${title}, including any you change later.`
          }
        />
        <div className="flex flex-col gap-2">
          <span className="label-sm">
            {graded} of {rows.length} graded
          </span>
          <ProgressBar percentage={rows.length ? (graded / rows.length) * 100 : 0} />
        </div>
        <Table columns={columns} rows={rows} rowKey={({ student }) => student._id} empty="No students are enrolled yet"
          emptyHint="Each student gets a row here, with their submission and mark." />
      </section>
    </div>
  );
};

export default SubmissionsPage;
