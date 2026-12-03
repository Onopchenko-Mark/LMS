import type { CellStatus, GradedItem } from "@/schema/gradebook.types";
import { roundPoints } from "./quiz";

const STAFF: Record<CellStatus, string> = { graded: "Graded", submitted: "Ungraded", missing: "Missing", open: "-" };
const STUDENT: Record<CellStatus, string> = { graded: "Graded", submitted: "Submitted", missing: "Missing", open: "Open" };

// Staff read "submitted" as work to grade; a student reads it as handed in (marks not released yet).
export const statusLabel = (status: CellStatus, staff = false) => (staff ? STAFF : STUDENT)[status];

// Whether a quiz needs a "quiz" tag beside its title: not when the title already says so ("Quiz 1: ...").
export const needsQuizTag = ({ kind, title }: { kind: string; title: string }) => kind === "quiz" && !/\bquiz\b/i.test(title);

// "67.1%", or "-" when nothing counts yet.
export const formatPercent = (value: number | null) => (value === null ? "-" : `${value.toFixed(1)}%`);
export const formatPoints = (value: number) => `${value.toFixed(1)} / 100`;

// "2.5 / 10", "0.3 / 0.3": a mark out of a total, float noise removed.
export const formatMark = (mark: number, total: number) => `${roundPoints(mark)} / ${roundPoints(total)}`;

// The weight not given to any item yet (weights may add up to less than 100), float noise removed.
export const unallocatedWeight = (items: Pick<GradedItem, "weight">[]) =>
  Math.max(0, Math.round((100 - items.reduce((sum, item) => sum + item.weight, 0)) * 100) / 100);
