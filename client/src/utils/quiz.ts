import type { QuizQuestion } from "@/schema/quiz.types";

// "4:05" or "1:02:09"; negative time shows as "0:00".
export function formatCountdown(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const [h, m, s] = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60];
  const pad = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

// Milliseconds left of a timed attempt, or null when the quiz is untimed.
export const timeLeft = (startedAt: string, timeLimit: number | null, now = Date.now()) =>
  timeLimit ? new Date(startedAt).getTime() + timeLimit * 6e4 - now : null;

// Server clock minus this device's clock, from a server timestamp; 0 when missing or invalid.
// Callers pass Date.now() + skew as `now` so a countdown runs on the server's clock.
export const clockSkew = (serverNow: string | undefined, now = Date.now()) => {
  const server = Date.parse(serverNow ?? "");
  return Number.isFinite(server) ? server - now : 0;
};

// Whether the server still accepts a submit with `left` (timeLeft) to go: untimed (null), or
// within the time limit plus its 60s grace.
export const withinGrace = (left: number | null) => (left ?? 0) > -6e4;

export const canStillSubmit = (startedAt: string, timeLimit: number | null, now = Date.now()) =>
  withinGrace(timeLeft(startedAt, timeLimit, now));

// "1 question", "3 questions".
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// Answers saved as JSON for an attempt of `count` questions; anything else (missing, corrupt,
// another quiz's shape) gives a fresh all-null list.
export function savedAnswers(raw: string | null, count: number): (number | null)[] {
  try {
    const list = JSON.parse(raw ?? "null");
    if (Array.isArray(list) && list.length === count && list.every((a) => a === null || Number.isInteger(a))) return list;
  } catch {}
  return Array(count).fill(null);
}

export const unanswered = (answers: (number | null)[]) => answers.filter((a) => a === null).length;

// Points to 2 decimals, float noise removed: 0.1 + 0.2 -> 0.3.
export const roundPoints = (n: number) => Math.round(n * 100) / 100;

export const totalPoints = (questions: Pick<QuizQuestion, "points">[]) =>
  roundPoints(questions.reduce((sum, q) => sum + (q.points || 0), 0));

// The first problem with a question as the server would see it, or null when it is valid.
export function questionError({ prompt, options, correct, points }: QuizQuestion) {
  if (!prompt.trim()) return "needs a prompt";
  if (options.length < 2 || options.length > 6) return "needs 2 to 6 options";
  if (options.some((o) => !o.trim())) return "has an empty option";
  if (correct === undefined || correct < 0 || correct >= options.length) return "needs a correct option";
  if (!(points > 0)) return "needs more than 0 points";
  if (Math.abs(points * 100 - Math.round(points * 100)) >= 1e-6) return "can have at most 2 decimal places";
  return null;
}

// A copy of list with the item at `from` moved to `to` (out of range: unchanged).
export function move<T>(list: T[], from: number, to: number) {
  if (to < 0 || to >= list.length) return list;
  const copy = [...list];
  copy.splice(to, 0, ...copy.splice(from, 1));
  return copy;
}
