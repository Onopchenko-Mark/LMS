import Link from "next/link";
import type { Deadline, DeadlineStatus } from "@/schema/deadline.types";
import relativeDue from "@/utils/relativeDue";
import EmptyState, { Art } from "@/components/EmptyState";

const CHIPS: Record<DeadlineStatus, [string, string]> = {
  "not started": ["Not started", "bg-gray-100 text-lms-black-400"],
  submitted: ["Submitted", "bg-purple-100 text-lms-purple-600"],
  late: ["Late", "bg-red-100 text-red-600"],
  graded: ["Graded", "bg-green-100 text-green-700"],
};

type DeadlineListProps = {
  deadlines: Deadline[];
  empty: string;
  emptyHint?: string;
  emptyArt?: Art; // makes the empty state a full panel with a drawing, for a page's main column
  showCourse?: boolean;
};

// One card per deadline, linking to the item: the title on its own line (narrow columns never split
// a word to make room for the chip), then the "due in 2 days" style label and the status chip.
const DeadlineList = ({ deadlines, empty, emptyHint, emptyArt, showCourse = false }: DeadlineListProps) => {
  if (!deadlines.length) return <EmptyState compact={!emptyArt} art={emptyArt} title={empty} text={emptyHint} />;
  return (
    <ul className="flex w-full flex-col gap-2">
      {deadlines.map((d) => {
        const [label, colors] = CHIPS[d.status];
        const due = relativeDue(d.dueDate);
        return (
          <li key={d._id}>
            <Link href={d.url} className="flex flex-col gap-2 rounded-lg bg-white px-4 py-3 shadow-small hover:shadow-medium">
              <span className="label-bold [overflow-wrap:anywhere]">
                {d.title}
                {d.kind === "quiz" && <span className="label-sm text-lms-purple-500"> (quiz)</span>}
              </span>
              <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <span className="label-sm min-w-0 [overflow-wrap:anywhere]">
                  {showCourse && `${d.course.title} - `}
                  <span className={due.endsWith("overdue") ? "text-red-500" : ""}>{due}</span>
                </span>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${colors}`}>{label}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
};

export default DeadlineList;
