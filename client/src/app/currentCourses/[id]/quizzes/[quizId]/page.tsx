"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { ChevronLeft } from "lucide-react";
import toast from "react-hot-toast";
import { useCourseContext } from "@/context/CourseContext";
import Quiz, { QuizAttempt } from "@/schema/quiz.types";
import api from "@/utils/axiosInstance";
import { formatDateTime as when, isPastDue } from "@/utils/dueDate";
import { formatMark } from "@/utils/gradebook";
import { canStillSubmit, clockSkew, plural } from "@/utils/quiz";
import handleAxiosError from "@/utils/handleAxiosError";
import Button from "@/components/Buttons/Button";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import Modal from "@/components/layouts/Modal";
import QuizQuestionCard from "@/components/QuizQuestionCard";
import QuizSummary from "@/components/QuizSummary";
import TakeQuiz from "./TakeQuiz";

// skew: the server's clock minus this device's, measured as the attempt arrives; loadedAt: the
// server's time then, so the page decides once whether the attempt is still open (TakeQuiz then
// runs the clock).
type MyAttempt = QuizAttempt & { skew: number; loadedAt: number };

// The student's attempt, or null when they have not started (404).
const getAttempt = (url: string) =>
  api.get<QuizAttempt>(`${url}/attempt`).then(
    ({ data }): MyAttempt => {
      const skew = clockSkew(data.serverNow);
      return { ...data, skew, loadedAt: Date.now() + skew };
    },
    (error) => {
      if (isAxiosError(error) && error.response?.status === 404) return null;
      throw error;
    }
  );

// A quiz for a member: students start it (one attempt), take it, and then see their score and the
// correct answers once visible (released or past due). Staff get a link to the results.
const QuizPage = () => {
  const { quizId } = useParams<{ quizId: string }>();
  const { course, role, refreshDeadlines } = useCourseContext();
  const courseId = course?._id;
  const url = `/courses/${courseId}/quizzes/${quizId}`;
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [attempt, setAttempt] = useState<MyAttempt | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(false);
  const [closed, setClosed] = useState(false); // the attempt is final: submitted, or refused by the server
  const [checking, setChecking] = useState(false); // closed without a result in hand: reloading it
  const student = role === "student";

  const load = useCallback(() => {
    if (!courseId) return;
    Promise.all([api.get<Quiz>(url), student ? getAttempt(url) : null])
      .then(([one, mine]) => {
        setQuiz(one.data);
        setAttempt(mine);
        setChecking(false);
      })
      .catch(handleAxiosError)
      .finally(() => setLoading(false));
  }, [courseId, url, student]);
  useEffect(load, [load]);
  const finish = useCallback(
    (submitted?: QuizAttempt) => {
      setClosed(true);
      if (submitted?.submittedAt) setAttempt({ ...submitted, skew: 0, loadedAt: 0 }); // closed: the clock no longer matters
      else setChecking(true);
      load();
      refreshDeadlines();
    },
    [load, refreshDeadlines]
  );

  const start = async () => {
    setConfirming(false);
    try {
      await api.post(`${url}/start`);
      toast.success("Quiz started");
      load();
    } catch (error) {
      handleAxiosError(error);
    }
  };

  if (loading) return <LoadingSpinner text="Loading quiz..." className="w-full flex items-center justify-center flex-col gap-4 py-8" />;
  if (!quiz) return <h3 className="text-lms-purple-500">Couldn&apos;t load this quiz</h3>;

  const { questions, timeLimit, total } = quiz;
  const shown = attempt?.score !== undefined; // the score and correct answers are visible
  const taking = attempt && !attempt.submittedAt && !closed && canStillSubmit(attempt.startedAt, timeLimit, attempt.loadedAt);
  const status = !student ? (
    <Link href={`/manageCourses/${courseId}/quizzes/${quizId}`} className="label-sm text-lms-purple-500">
      Open the results
    </Link>
  ) : !attempt ? (
    total ? (
      <Button text="Start quiz" className="self-start" onClick={() => setConfirming(true)} />
    ) : (
      <p className="label-sm">This quiz has no questions yet.</p>
    )
  ) : attempt.submittedAt ? (
    <div className="flex flex-col gap-1">
      <span className="label">
        Submitted {when(attempt.submittedAt)}
        {attempt.late && <span className="text-red-500"> (late)</span>}
      </span>
      {shown ? (
        <span className="text-3xl font-medium text-lms-purple-600">
          {formatMark(attempt.score ?? 0, total)}
        </span>
      ) : (
        <span className="label-sm">Your score and the correct answers appear once they are released or the due date passes.</span>
      )}
    </div>
  ) : taking ? null : checking ? (
    <p className="label-sm">Checking your attempt...</p>
  ) : (
    <p className="label-sm">Time ran out before this attempt was submitted.</p>
  );

  return (
    <div className="flex flex-col gap-6 w-full">
      {confirming && (
        <Modal title="Start quiz?" closeModal={() => setConfirming(false)} footer={<Button text="Start" onClick={start} />}>
          <p className="label text-center">
            You get one attempt.{" "}
            {timeLimit
              ? `Once you start you have ${plural(timeLimit, "minute")}, and the quiz submits itself when the time runs out.`
              : "There is no time limit, but you cannot start again after you submit."}
            {isPastDue(quiz.dueDate) && " The due date has passed, so your attempt will be marked late."}
          </p>
        </Modal>
      )}
      {taking && questions && (
        <TakeQuiz url={url} quiz={quiz} questions={questions} startedAt={attempt.startedAt} skew={attempt.skew} onDone={finish} />
      )}
      <Link href={`/currentCourses/${courseId}/modules`} className="flex items-center gap-1 label-sm text-lms-purple-500">
        <ChevronLeft size={18} /> All modules
      </Link>
      <QuizSummary quiz={quiz}>{status}</QuizSummary>
      {shown && attempt && questions?.map((q, i) => <QuizQuestionCard key={i} index={i} question={q} answer={attempt.answers[i]} />)}
    </div>
  );
};

export default QuizPage;
