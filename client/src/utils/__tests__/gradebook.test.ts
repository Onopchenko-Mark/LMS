import { formatMark, formatPercent, formatPoints, needsQuizTag, statusLabel, unallocatedWeight } from "../gradebook";

describe("statusLabel", () => {
  it.each([
    ["graded", "Graded", "Graded"],
    ["submitted", "Ungraded", "Submitted"],
    ["missing", "Missing", "Missing"],
    ["open", "-", "Open"],
  ] as const)("%s -> staff %p, student %p", (status, staff, student) => {
    expect(statusLabel(status, true)).toBe(staff);
    expect(statusLabel(status)).toBe(student);
  });
});

describe("formatPercent / formatPoints", () => {
  it("rounds to one decimal and shows - when there is no current grade", () => {
    expect(formatPercent(67.142857)).toBe("67.1%");
    expect(formatPercent(0)).toBe("0.0%");
    expect(formatPercent(null)).toBe("-");
    expect(formatPoints(47)).toBe("47.0 / 100");
  });
});

describe("unallocatedWeight", () => {
  it.each([
    [[], 100],
    [[40, 30, 0], 30],
    [[33.3, 33.3, 33.4], 0],
    [[0.1, 0.2], 99.7],
  ])("%p -> %p", (weights, left) => expect(unallocatedWeight(weights.map((weight) => ({ weight })))).toBe(left));
});

describe("formatMark", () => {
  it("shows a mark out of a total without float noise", () => {
    expect([formatMark(0.1 + 0.2, 0.30000000000000004), formatMark(2, 5), formatMark(2.5, 10)]).toEqual(["0.3 / 0.3", "2 / 5", "2.5 / 10"]);
  });
});

describe("needsQuizTag", () => {
  it("tags a quiz only when its title does not already say quiz", () => {
    expect(needsQuizTag({ kind: "quiz", title: "Loops" })).toBe(true);
    expect(needsQuizTag({ kind: "quiz", title: "Quiz 1: Python basics" })).toBe(false);
    expect(needsQuizTag({ kind: "quiz", title: "Pop quiz" })).toBe(false);
    expect(needsQuizTag({ kind: "quiz", title: "Quizzes and loops" })).toBe(true);
    expect(needsQuizTag({ kind: "assignment", title: "Loops" })).toBe(false);
  });
});
