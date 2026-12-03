"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import toast from "react-hot-toast";
import Quiz, { QuizAttempt, QuizQuestion } from "@/schema/quiz.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { canStillSubmit, formatCountdown, plural, savedAnswers, timeLeft, unanswered, withinGrace } from "@/utils/quiz";
import Button from "@/components/Buttons/Button";
import Modal from "@/components/layouts/Modal";
import QuizQuestionCard from "@/components/QuizQuestionCard";

type TakeQuizProps = {
  url: string;
  quiz: Quiz;
  questions: QuizQuestion[];
  startedAt: string;
  skew: number; // server clock minus this device's clock (clockSkew)
  onDone: (submitted?: QuizAttempt) => void;
};

// sessionStorage can be missing or throw (private mode, blocked storage); answers then live in state only.
const storage = (run: (s: Storage) => string | null | void) => {
  try {
    return run(sessionStorage) ?? null;
  } catch {
    return null;
  }
};
const RETRY_MS = 5000; // between automatic submits after a failed one, once time is up

// A started attempt, all questions on one page over the course pages (so no link leads away),
// with a countdown on the server's clock that submits at zero (retrying a failed submit within the
// grace period) and a warning before the tab is closed or reloaded.
// Answers are kept in sessionStorage per attempt, so Back/Forward, a reload or a crash resumes them.
// onDone runs once the attempt is final: submitted (with the submitted attempt), or refused with 409
// (too late, already submitted).
const TakeQuiz = ({ url, quiz, questions, startedAt, skew, onDone }: TakeQuizProps) => {
  const key = `${url}:${startedAt}`;
  const [answers, setAnswers] = useState(() => savedAnswers(storage((s) => s.getItem(key)), questions.length));
  const [left, setLeft] = useState(() => timeLeft(startedAt, quiz.timeLimit, Date.now() + skew));
  const [confirming, setConfirming] = useState(false);
  const sending = useRef(false);
  const [failures, setFailures] = useState(0); // submits that failed without a 409 (may be retried)
  const expired = left !== null && left <= 0;
  const missing = unanswered(answers);
  const done = useCallback(
    (submitted?: QuizAttempt) => {
      storage((s) => s.removeItem(key));
      onDone(submitted);
    },
    [key, onDone]
  );

  const submit = useCallback(
    (final: (number | null)[]) => {
      if (sending.current) return;
      sending.current = true;
      api
        .post<QuizAttempt>(`${url}/submit`, { answers: final })
        .then(({ data }) => {
          toast.success("Quiz submitted");
          done(data);
        })
        .catch((error) => {
          handleAxiosError(error);
          if (isAxiosError(error) && error.response?.status === 409) done();
          else {
            sending.current = false;
            setFailures((n) => n + 1);
          }
        });
    },
    [url, done]
  );

  // Time running out closes the confirmation, as the attempt submits itself
  const [wasExpired, setWasExpired] = useState(expired);
  if (expired !== wasExpired) {
    setWasExpired(expired);
    if (expired) setConfirming(false);
  }

  useEffect(() => {
    storage((s) => s.setItem(key, JSON.stringify(answers)));
  }, [key, answers]);

  useEffect(() => {
    if (!quiz.timeLimit) return;
    const timer = setInterval(() => setLeft(timeLeft(startedAt, quiz.timeLimit, Date.now() + skew)), 1000);
    return () => clearInterval(timer);
  }, [startedAt, quiz.timeLimit, skew]);

  useEffect(() => {
    if (expired) submit(answers);
  }, [expired, answers, submit]);

  // A submit failed after time ran out: try again every few seconds, and at once when the browser
  // is back online, while the server still accepts it (the time limit plus its grace).
  useEffect(() => {
    if (!expired || !failures || !canStillSubmit(startedAt, quiz.timeLimit, Date.now() + skew)) return;
    const retry = () => submit(answers);
    const timer = setTimeout(retry, RETRY_MS);
    window.addEventListener("online", retry);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("online", retry);
    };
  }, [expired, failures, answers, submit, startedAt, quiz.timeLimit, skew]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const confirmSubmit = () => {
    setConfirming(false);
    submit(answers);
  };

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-lms-white">
      {confirming && (
        <Modal title="Submit quiz?" closeModal={() => setConfirming(false)} footer={<Button text="Submit" onClick={confirmSubmit} />}>
          <p className="label text-center">
            {missing ? `${plural(missing, "question")} ${missing === 1 ? "is" : "are"} unanswered.` : "You have answered every question."}{" "}
            You cannot change your answers after submitting.
          </p>
        </Modal>
      )}
      <div className="max-w-3xl mx-auto px-8 pb-12 flex flex-col gap-6">
        <header className="sticky top-0 z-10 flex justify-between items-center gap-4 py-6 bg-lms-white">
          <div className="flex flex-col min-w-0">
            <h3>{quiz.title}</h3>
            <span className="label-sm">
              {questions.length - missing} of {questions.length} answered
            </span>
          </div>
          {left !== null && (
            <span className={`shrink-0 text-2xl font-medium ${left < 6e4 ? "text-red-500" : "text-lms-purple-600"}`}>
              {expired ? "Time is up" : formatCountdown(left)}
            </span>
          )}
        </header>
        {expired && failures > 0 && (
          <p role="alert" className="label text-red-500">
            Your answers have not been submitted yet. {withinGrace(left) ? "Trying again..." : "Press Submit quiz to try again."}
          </p>
        )}
        {questions.map((q, i) => (
          <QuizQuestionCard
            key={i}
            index={i}
            question={q}
            answer={answers[i]}
            onAnswer={expired ? undefined : (option) => setAnswers((list) => list.map((a, k) => (k === i ? option : a)))}
          />
        ))}
        <Button text="Submit quiz" className="self-end" onClick={() => setConfirming(true)} />
      </div>
    </div>
  );
};

export default TakeQuiz;
