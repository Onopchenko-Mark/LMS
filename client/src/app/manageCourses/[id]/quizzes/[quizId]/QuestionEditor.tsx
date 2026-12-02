"use client";
import { useState } from "react";
import toast from "react-hot-toast";
import Quiz, { QuizQuestion } from "@/schema/quiz.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { move, plural, questionError, totalPoints } from "@/utils/quiz";
import Button from "@/components/Buttons/Button";
import IconButton from "@/components/Buttons/IconButton";
import Input from "@/components/Inputs/Input";
import TextInput from "@/components/Inputs/TextInput";
import QuizQuestionCard from "@/components/QuizQuestionCard";

type QuestionEditorProps = {
  url: string; // the quiz's PATCH route
  saved: QuizQuestion[];
  lock: string | null; // why the questions are read-only, or null when they can be edited
  onSaved: (quiz: Quiz) => void;
};

const blank = (): QuizQuestion => ({ prompt: "", options: ["", ""], correct: 0, points: 1 });
const card = "w-full flex flex-col gap-3 px-8 py-6 rounded-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium";

// Add, edit, reorder and remove questions, saved together; read-only (correct options marked) when locked.
const QuestionEditor = ({ url, saved, lock, onSaved }: QuestionEditorProps) => {
  const [questions, setQuestions] = useState(saved);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(questions) !== JSON.stringify(saved);
  const update = (i: number, patch: Partial<QuizQuestion>) =>
    setQuestions((list) => list.map((q, k) => (k === i ? { ...q, ...patch } : q)));
  const removeOption = ({ options, correct = -1 }: QuizQuestion, i: number, o: number) =>
    update(i, { options: options.filter((_, k) => k !== o), correct: correct === o ? undefined : correct > o ? correct - 1 : correct });

  const save = async () => {
    const bad = questions.findIndex((q) => questionError(q));
    if (!questions.length) return toast.error("Add at least one question.");
    if (bad >= 0) return toast.error(`Question ${bad + 1} ${questionError(questions[bad])}.`);
    setSaving(true);
    try {
      const { data } = await api.patch<Quiz>(url, { questions });
      onSaved(data);
      setQuestions(data.questions ?? []);
      toast.success("Questions saved");
    } catch (error) {
      handleAxiosError(error);
    }
    setSaving(false);
  };

  return (
    <div className="w-full flex flex-col gap-4">
      <div className="flex justify-between items-baseline gap-4">
        <h3>Questions</h3>
        <span className="label-sm">
          {plural(questions.length, "question")}, {plural(totalPoints(questions), "point")} in total
        </span>
      </div>
      {lock && <p className="label-sm">{lock}</p>}
      {lock
        ? saved.map((q, i) => <QuizQuestionCard key={i} index={i} question={q} />)
        : questions.map((q, i) => (
            <section key={i} className={card}>
              <div className="flex justify-between items-center gap-4">
                <span className="label-sm text-lms-purple-500">Question {i + 1}</span>
                <div className="flex gap-2">
                  <IconButton icon="up" ariaLabel="Move up" disabled={i === 0} onClick={() => setQuestions(move(questions, i, i - 1))} />
                  <IconButton icon="down" ariaLabel="Move down" disabled={i === questions.length - 1} onClick={() => setQuestions(move(questions, i, i + 1))} />
                  <IconButton icon="trash" ariaLabel="Remove question" onClick={() => setQuestions(questions.filter((_, k) => k !== i))} />
                </div>
              </div>
              <Input name={`prompt-${i}`} type="textarea" label="Prompt" value={q.prompt} onChange={(e) => update(i, { prompt: e.target.value })} />
              <span className="label-sm">Options (pick the correct one)</span>
              {q.options.map((option, o) => (
                <div key={o} className="flex items-center gap-3">
                  <input
                    type="radio"
                    name={`correct-${i}`}
                    aria-label={`Option ${o + 1} is correct`}
                    checked={q.correct === o}
                    onChange={() => update(i, { correct: o })}
                  />
                  <TextInput
                    name={`option-${i}-${o}`}
                    placeholder={`Option ${o + 1}`}
                    value={option}
                    onChange={(e) => update(i, { options: q.options.map((x, k) => (k === o ? e.target.value : x)) })}
                  />
                  {q.options.length > 2 && <IconButton icon="close" ariaLabel="Remove option" onClick={() => removeOption(q, i, o)} />}
                </div>
              ))}
              {q.options.length < 6 && (
                <button type="button" className="label-sm text-lms-purple-500 self-start" onClick={() => update(i, { options: [...q.options, ""] })}>
                  Add option
                </button>
              )}
              <Input
                name={`points-${i}`}
                type="number"
                label="Points"
                min={0}
                step={0.01}
                value={Number.isNaN(q.points) ? "" : q.points}
                onChange={(e) => update(i, { points: e.target.value === "" ? NaN : Number(e.target.value) })}
              />
            </section>
          ))}
      {!lock && (
        <div className="flex gap-4">
          <Button text="Add question" appearance="hollow" onClick={() => setQuestions([...questions, blank()])} />
          <Button text={saving ? "Saving..." : "Save questions"} disabled={saving || !dirty} onClick={save} />
        </div>
      )}
    </div>
  );
};

export default QuestionEditor;
