import { render, screen } from "@testing-library/react";
import QuizSummary from "../QuizSummary";
import type Quiz from "@/schema/quiz.types";

describe("QuizSummary", () => {
  it("lets a long title shrink beside the action", () => {
    const quiz: Quiz = { _id: "q1", title: "Week3_Recursion_and_Memoization_Practice_Session", description: "", dueDate: null, weight: 10, timeLimit: 10, released: true, total: 5 };
    render(<QuizSummary quiz={quiz} action={<button>Edit</button>} />);
    const heading = screen.getByRole("heading", { level: 3, name: /Week3_Recursion/ });
    expect(heading).toHaveClass("min-w-0");
    expect(screen.getByRole("button", { name: "Edit" }).parentElement).toBe(heading.parentElement);
  });
});
