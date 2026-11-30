import type { QuizQuestion } from "@/schema/quiz.types";
import { plural } from "@/utils/quiz";

type QuizQuestionCardProps = {
  index: number;
  question: QuizQuestion;
  answer?: number | null; // the student's choice
  onAnswer?: (option: number) => void; // absent: read-only
};

// One multiple-choice question. When `question.correct` is known the right option is marked,
// and a wrong or missing answer too.
const QuizQuestionCard = ({ index, question, answer, onAnswer }: QuizQuestionCardProps) => {
  const { prompt, options, correct, points } = question;
  return (
    <section className="w-full flex flex-col gap-3 px-8 py-6 rounded-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium">
      <div className="flex justify-between gap-4 label-sm text-lms-purple-500">
        <span>Question {index + 1}</span>
        <span>{plural(points, "point")}</span>
      </div>
      <p className="label whitespace-pre-wrap">{prompt}</p>
      {answer === null && correct !== undefined && <p className="label-sm text-red-500">No answer</p>}
      {options.map((option, i) => {
        const [chosen, right] = [answer === i, correct === i];
        const tone = right ? "outline-lms-green" : chosen ? (correct === undefined ? "outline-lms-purple-500" : "outline-red-500") : "outline-white/50";
        const note = [chosen && correct !== undefined && "Your answer", right && "Correct"].filter(Boolean).join(", ");
        return (
          <label key={i} className={`flex items-center gap-3 px-4 py-2 rounded-md bg-white/10 outline outline-2 ${tone} ${onAnswer ? "cursor-pointer" : ""}`}>
            <input type="radio" name={`question-${index}`} checked={chosen} disabled={!onAnswer} onChange={() => onAnswer?.(i)} />
            <span className="label-sm flex-1">{option}</span>
            {note && <span className={`label-sm ${right ? "text-lms-green" : "text-red-500"}`}>{note}</span>}
          </label>
        );
      })}
    </section>
  );
};

export default QuizQuestionCard;
