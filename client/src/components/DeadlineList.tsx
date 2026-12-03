import Link from "next/link";
import type { Deadline, DeadlineStatus, ToGrade } from "@/schema/deadline.types";
import relativeDue, { activityDueLabel } from "@/utils/relativeDue";
import { needsQuizTag } from "@/utils/gradebook";
import EmptyState, { Art } from "@/components/EmptyState";

type Chip = [string, string]; // label, colors
const CHIPS: Record<DeadlineStatus, Chip> = {
  "not started": ["Not started", "bg-gray-100 text-lms-black-400"],
  submitted: ["Submitted", "bg-purple-100 text-lms-purple-600"],
  late: ["Late", "bg-red-100 text-red-600"],
  graded: ["Graded", "bg-green-100 text-green-700"],
};

type ListProps = {
  empty: string;
  emptyHint?: string;
  emptyArt?: Art; // makes the empty state a full panel with a drawing, for a page's main column
  showCourse?: boolean;
};

type CardProps = { href: string; title: string; quiz?: boolean; course?: string; due: string; chips: Chip[] };

// One card per item, linking to it: the title on its own line (narrow columns never split a word
// to make room for a chip), then the "due in 2 days" style label and the chips.
const Card = ({ href, title, quiz, course, due, chips }: CardProps) => (
  <li>
    <Link href={href} className="flex flex-col gap-2 rounded-lg bg-white px-4 py-3 shadow-small hover:shadow-medium">
      <span className="label-bold [overflow-wrap:anywhere]">
        {title}
        {quiz && <span className="label-sm text-lms-purple-500"> (quiz)</span>}
      </span>
      <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="label-sm min-w-0 [overflow-wrap:anywhere]">
          {course && `${course} - `}
          <span className={due.endsWith("overdue") ? "text-red-500" : ""}>{due}</span>
        </span>
        {chips.length > 0 && (
          <span className="flex shrink-0 gap-1.5">
            {chips.map(([label, colors]) => (
              <span key={label} className={`rounded-full px-2 py-0.5 text-xs font-medium ${colors}`}>
                {label}
              </span>
            ))}
          </span>
        )}
      </span>
    </Link>
  </li>
);

const List = <T,>({ items, empty, emptyHint, emptyArt, card }: ListProps & { items: T[]; card: (item: T) => React.ReactNode }) =>
  items.length ? (
    <ul className="flex w-full flex-col gap-2">{items.map(card)}</ul>
  ) : (
    <EmptyState compact={!emptyArt} art={emptyArt} title={empty} text={emptyHint} />
  );

// The caller's deadlines: as a student with their status, as staff without one.
const DeadlineList = ({ deadlines, showCourse = false, ...props }: ListProps & { deadlines: Deadline[] }) => (
  <List
    {...props}
    items={deadlines}
    card={(d) => (
      <Card key={d._id} href={d.url} title={d.title} quiz={needsQuizTag(d)} course={showCourse ? d.course.title : undefined}
        due={relativeDue(d.dueDate)} chips={d.role === "student" ? [CHIPS[d.status]] : []} />
    )}
  />
);

// Staff: the assignments with submissions waiting for a mark. Past the due date it says when it
// was due, not "overdue": the students handed their work in.
export const ToGradeList = ({ showCourse = false, ...props }: ListProps & { items: ToGrade[] }) => (
  <List
    {...props}
    card={(a) => (
      <Card key={a._id} href={a.url} title={a.title} course={showCourse ? a.course.title : undefined} due={activityDueLabel(a.dueDate ?? "")}
        chips={[[`${a.ungraded} to grade`, CHIPS.submitted[1]], ...(a.late ? [[`${a.late} late`, CHIPS.late[1]] as Chip] : [])]} />
    )}
  />
);

export default DeadlineList;
