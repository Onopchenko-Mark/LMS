import Link from "next/link";
import type { Deadline, DeadlineStatus } from "@/schema/deadline.types";
import relativeDue from "@/utils/relativeDue";

const CHIPS: Record<DeadlineStatus, [string, string]> = {
  "not started": ["Not started", "bg-gray-100 text-lms-black-400"],
  submitted: ["Submitted", "bg-purple-100 text-lms-purple-600"],
  late: ["Late", "bg-red-100 text-red-600"],
  graded: ["Graded", "bg-green-100 text-green-700"],
};

type DeadlineListProps = { deadlines: Deadline[]; empty: string; showCourse?: boolean };

// One card per deadline, linking to the item: title, status chip, and "due in 2 days" style label.
const DeadlineList = ({ deadlines, empty, showCourse = false }: DeadlineListProps) => {
  if (!deadlines.length) return <p className="label-sm">{empty}</p>;
  return (
    <ul className="flex w-full flex-col gap-2">
      {deadlines.map((d) => {
        const [label, colors] = CHIPS[d.status];
        const due = relativeDue(d.dueDate);
        return (
          <li key={d._id}>
            <Link href={d.url} className="flex flex-col gap-1 rounded-lg bg-white px-4 py-3 shadow-small hover:shadow-medium">
              <span className="flex items-start justify-between gap-2">
                <span className="label-bold min-w-0 break-words">
                  {d.title}
                  {d.kind === "quiz" && <span className="label-sm text-lms-purple-500"> (quiz)</span>}
                </span>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${colors}`}>{label}</span>
              </span>
              <span className="label-sm break-words">
                {showCourse && `${d.course.title} - `}
                <span className={due.endsWith("overdue") ? "text-red-500" : ""}>{due}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
};

export default DeadlineList;
