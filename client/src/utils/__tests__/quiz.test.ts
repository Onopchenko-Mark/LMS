import { canStillSubmit, formatCountdown, move, plural, questionError, savedAnswers, timeLeft, totalPoints, unanswered } from "../quiz";

const q = { prompt: "2 + 2?", options: ["3", "4"], correct: 1, points: 2 };

describe("formatCountdown", () => {
  it("shows minutes and seconds, hours when needed, and never goes below zero", () => {
    expect([245e3, 3729e3, 59_001, 0, -5e3].map(formatCountdown)).toEqual(["4:05", "1:02:09", "1:00", "0:00", "0:00"]);
  });
});

describe("timeLeft", () => {
  it("counts down from the start plus the limit, and is null when untimed", () => {
    const start = "2026-12-01T10:00:00.000Z";
    expect(timeLeft(start, 10, Date.parse("2026-12-01T10:04:00.000Z"))).toBe(6 * 6e4);
    expect(timeLeft(start, 10, Date.parse("2026-12-01T10:11:00.000Z"))).toBe(-6e4);
    expect(timeLeft(start, null)).toBeNull();
  });
});

describe("canStillSubmit", () => {
  it("allows a submit until a minute past the limit, and always when untimed", () => {
    const start = "2026-12-01T10:00:00.000Z";
    expect(canStillSubmit(start, 10, Date.parse("2026-12-01T10:10:59.000Z"))).toBe(true);
    expect(canStillSubmit(start, 10, Date.parse("2026-12-01T10:11:00.000Z"))).toBe(false);
    expect(canStillSubmit(start, null, Date.parse("2030-01-01T00:00:00.000Z"))).toBe(true);
  });
});

describe("plural", () => {
  it("adds an s unless the count is one", () => {
    expect([0, 1, 2].map((n) => plural(n, "question"))).toEqual(["0 questions", "1 question", "2 questions"]);
  });
});

describe("unanswered and totalPoints", () => {
  it("count the nulls and add up the points", () => {
    expect(unanswered([0, null, 2, null])).toBe(2);
    expect(totalPoints([{ points: 2 }, { points: 3.5 }, { points: NaN }])).toBe(5.5);
  });
});

describe("questionError", () => {
  it("accepts a valid question and names the first problem otherwise", () => {
    expect(questionError(q)).toBeNull();
    expect(
      [
        { ...q, prompt: " " },
        { ...q, options: ["4"], correct: 0 },
        { ...q, options: ["1", "2", "3", "4", "5", "6", "7"] },
        { ...q, options: ["4", " "] },
        { ...q, correct: undefined },
        { ...q, correct: 2 },
        { ...q, points: 0 },
        { ...q, points: NaN },
      ].map(questionError)
    ).toEqual([
      "needs a prompt", "needs 2 to 6 options", "needs 2 to 6 options", "has an empty option",
      "needs a correct option", "needs a correct option", "needs more than 0 points", "needs more than 0 points",
    ]);
  });
});

describe("move", () => {
  it("moves one item and leaves the list alone when the target is out of range", () => {
    const list = ["a", "b", "c"];
    expect(move(list, 0, 1)).toEqual(["b", "a", "c"]);
    expect(move(list, 2, 0)).toEqual(["c", "a", "b"]);
    expect(move(list, 0, -1)).toBe(list);
    expect(move(list, 2, 3)).toBe(list);
    expect(list).toEqual(["a", "b", "c"]);
  });
});

describe("savedAnswers", () => {
  it("restores a stored list of the right shape and starts fresh otherwise", () => {
    expect(savedAnswers("[1,null,0]", 3)).toEqual([1, null, 0]);
    expect(["[1,null]", "[1.5,0,0]", '["a",0,0]', "{", "{}", null].map((raw) => savedAnswers(raw, 3))).toEqual(
      Array(6).fill([null, null, null])
    );
  });
});
