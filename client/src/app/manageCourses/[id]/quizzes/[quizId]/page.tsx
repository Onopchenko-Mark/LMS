"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronLeft } from "lucide-react";
import { useCourseContext } from "@/context/CourseContext";
import Quiz, { StaffAttempt } from "@/schema/quiz.types";
import api from "@/utils/axiosInstance";
import { isStaff } from "@/utils/courseRole";
import { formatDateTime as when } from "@/utils/dueDate";
import { formatMark } from "@/utils/gradebook";
import handleAxiosError from "@/utils/handleAxiosError";
import { plural } from "@/utils/quiz";
import IconButton from "@/components/Buttons/IconButton";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import QuizSummary from "@/components/QuizSummary";
import ReleaseControl from "@/components/ReleaseControl";
import Table, { Column } from "@/components/Table";
import QuizDetailsModal from "../../modules/components/material/modals/QuizDetailsModal";
import QuestionEditor from "./QuestionEditor";

// Staff: a quiz's results and release. The instructor also edits its details and its questions,
// which lock once a student has started.
const QuizPage = () => {
  const { quizId } = useParams<{ quizId: string }>();
  const { course, role } = useCourseContext();
  const courseId = course?._id;
  const url = `/courses/${courseId}/quizzes/${quizId}`;
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [attempts, setAttempts] = useState<StaffAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const staff = isStaff(role);

  useEffect(() => {
    if (!courseId || !staff) return;
    Promise.all([api.get<Quiz>(url), api.get<StaffAttempt[]>(`${url}/attempts`)])
      .then(([one, list]) => {
        setQuiz(one.data);
        setAttempts(list.data);
      })
      .catch(handleAxiosError)
      .finally(() => setLoading(false));
  }, [courseId, url, staff]);

  if (!staff) return <h3 className="text-lms-purple-500">Only course staff can see quiz results</h3>;
  if (loading) return <LoadingSpinner text="Loading quiz..." className="w-full flex items-center justify-center flex-col gap-4 py-8" />;
  if (!quiz) return <h3 className="text-lms-purple-500">Couldn&apos;t load this quiz</h3>;

  const { released, title, total } = quiz;
  const instructor = role === "instructor";
  const lock = !instructor
    ? "Only the instructor can change the questions."
    : attempts.length
      ? `The questions are locked because ${plural(attempts.length, "student")} ${attempts.length === 1 ? "has" : "have"} started this quiz; changing them would unfairly change their marks.`
      : null;
  const columns: Column<StaffAttempt>[] = [
    { header: "Student", cell: ({ student }) => <span title={student.email}>{student.username}</span> },
    { header: "Submitted", cell: ({ submittedAt }) => (submittedAt ? when(submittedAt) : "In progress") },
    { header: "Late", cell: ({ late }) => (late ? <span className="text-red-500">Late</span> : "") },
    { header: "Score", cell: ({ score }) => (score === null ? "-" : formatMark(score, total)) },
  ];

  return (
    <div className="flex flex-col gap-6 w-full">
      {editing && <QuizDetailsModal quiz={quiz} closeModal={() => setEditing(false)} onSaved={setQuiz} />}
      <Link href={`/manageCourses/${courseId}/modules`} className="flex items-center gap-1 label-sm text-lms-purple-500">
        <ChevronLeft size={18} /> All modules
      </Link>
      <QuizSummary quiz={quiz} action={instructor && <IconButton icon="edit" ariaLabel="Edit quiz details" onClick={() => setEditing(true)} />}>
        <ReleaseControl<Quiz>
          url={`${url}/release`}
          released={released}
          onChange={setQuiz}
          status={
            released
              ? "Students can see their scores and the correct answers."
              : "Scores and correct answers are hidden from students until you release them or the due date passes."
          }
          confirm={
            released
              ? `Students will no longer see their scores and the correct answers for ${title} (until the due date passes).`
              : `Every student who has submitted ${title} will see their score and the correct answers.`
          }
        />
        <Table columns={columns} rows={attempts} rowKey={(a) => a._id} empty="No student has started this quiz yet"
          emptyHint="Each attempt shows up here with its score as soon as a student starts." />
      </QuizSummary>
      <QuestionEditor url={url} saved={quiz.questions ?? []} lock={lock} onSaved={setQuiz} />
    </div>
  );
};

export default QuizPage;
