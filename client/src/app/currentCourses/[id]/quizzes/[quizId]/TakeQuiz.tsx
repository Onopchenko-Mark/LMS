"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { isAxiosError } from "axios";
import toast from "react-hot-toast";
import Quiz, { QuizQuestion } from "@/schema/quiz.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { formatCountdown, plural, savedAnswers, timeLeft, unanswered } from "@/utils/quiz";
import Button from "@/components/Buttons/Button";
import Modal from "@/components/layouts/Modal";
import QuizQuestionCard from "@/components/QuizQuestionCard";

type TakeQuizProps = { url: string; quiz: Quiz; questions: QuizQuestion[]; startedAt: string; onDone: () => void };

// sessionStorage can be missing or throw (private mode, blocked storage); answers then live in state only.
const storage = (run: (s: Storage) => string | null | void) => {
  try {
    return run(sessionStorage) ?? null;
  } catch {
    return null;
  }
};

// A started attempt, all questions on one page over the course pages (so no link leads away),
// with a countdown that submits at zero and a warning before the tab is closed or reloaded.
// Answers are kept in sessionStorage per attempt, so Back/Forward, a reload or a crash resumes them.
// onDone runs once the attempt is final: submitted, or refused with 409 (too late, already submitted).
const TakeQuiz = ({ url, quiz, questions, startedAt, onDone }: TakeQuizProps) => {
  const key = `${url}:${startedAt}`;
  const [answers, setAnswers] = useState(() => savedAnswers(storage((s) => s.getItem(key)), questions.length));
  const [left, setLeft] = useState(() => timeLeft(startedAt, quiz.timeLimit));
  const [confirming, setConfirming] = useState(false);
  const sending = useRef(false);
  const expired = left !== null && left <= 0;
  const missing = unanswered(answers);
  const done = useCallback(() => {
    storage((s) => s.removeItem(key));
    onDone();
  }, [key, onDone]);

  const submit = useCallback(
    async (final: (number | null)[]) => {
      if (sending.current) return;
      sending.current = true;
      setConfirming(false);
      try {
        await api.post(`${url}/submit`, { answers: final });
        toast.success("Quiz submitted");
        done();
      } catch (error) {
        handleAxiosError(error);
        if (isAxiosError(error) && error.response?.status === 409) done();
        else sending.current = false;
      }
    },
    [url, done]
  );

  useEffect(() => {
    storage((s) => s.setItem(key, JSON.stringify(answers)));
  }, [key, answers]);

  useEffect(() => {
    if (!quiz.timeLimit) return;
    const timer = setInterval(() => setLeft(timeLeft(startedAt, quiz.timeLimit)), 1000);
    return () => clearInterval(timer);
  }, [startedAt, quiz.timeLimit]);

  useEffect(() => {
    if (expired) submit(answers);
  }, [expired, answers, submit]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-lms-white">
      {confirming && (
        <Modal title="Submit quiz?" closeModal={() => setConfirming(false)} footer={<Button text="Submit" onClick={() => submit(answers)} />}>
          <p className="label text-center">
            {missing ? `${plural(missing, "question")} ${missing === 1 ? "is" : "are"} unanswered.` : "You have answered every question."}{" "}
            You cannot change your answers after submitting.
          </p>
        </Modal>
      )}
      <div className="max-w-3xl mx-auto px-8 pb-12 flex flex-col gap-6">
        <header className="sticky top-0 z-10 flex justify-between items-center gap-4 py-6 bg-lms-white">
          <div className="flex flex-col">
            <h3>{quiz.title}</h3>
            <span className="label-sm">
              {questions.length - missing} of {questions.length} answered
            </span>
          </div>
          {left !== null && (
            <span className={`text-2xl font-medium ${left < 6e4 ? "text-red-500" : "text-lms-purple-600"}`}>
              {expired ? "Time is up" : formatCountdown(left)}
            </span>
          )}
        </header>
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
