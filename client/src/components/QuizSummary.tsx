import Quiz from "@/schema/quiz.types";
import { dueLabel } from "@/utils/dueDate";
import { plural, roundPoints } from "@/utils/quiz";

type QuizSummaryProps = { quiz: Quiz; action?: React.ReactNode; children?: React.ReactNode };

// A quiz's title, facts and description, with the page's own controls below.
const QuizSummary = ({ quiz, action, children }: QuizSummaryProps) => (
  <section className="w-full flex flex-col gap-4 px-8 py-6 rounded-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium">
    <div className="flex justify-between items-center gap-4">
      <h3 className="min-w-0">{quiz.title}</h3>
      {action}
    </div>
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 label-sm">
      <dt className="font-semibold text-lms-purple-500">Due</dt>
      <dd>{dueLabel(quiz.dueDate)}</dd>
      <dt className="font-semibold text-lms-purple-500">Time limit</dt>
      <dd>{quiz.timeLimit ? plural(quiz.timeLimit, "minute") : "None"}</dd>
      <dt className="font-semibold text-lms-purple-500">Points</dt>
      <dd>{roundPoints(quiz.total)}</dd>
      <dt className="font-semibold text-lms-purple-500">Weight</dt>
      <dd>{quiz.weight}% of the final grade</dd>
    </dl>
    {quiz.description && <p className="label-sm whitespace-pre-wrap">{quiz.description}</p>}
    {children}
  </section>
);

export default QuizSummary;
