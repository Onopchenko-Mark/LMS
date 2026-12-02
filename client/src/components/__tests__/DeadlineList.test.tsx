import { render, screen } from "@testing-library/react";
import DeadlineList from "../DeadlineList";
import type { Deadline } from "@/schema/deadline.types";

const day = 864e5;
const deadline = (title: string, dueIn: number, status: Deadline["status"]): Deadline => ({
  _id: title,
  kind: "assignment",
  title,
  dueDate: new Date(Date.now() + dueIn * day + Math.sign(dueIn) * 6e4).toISOString(), // a minute of slack
  course: { _id: "c1", title: "Algorithms" },
  url: `/currentCourses/c1/assignments/${title}`,
  status,
});

describe("DeadlineList", () => {
  it("links each item with its status chip and relative due label", () => {
    render(<DeadlineList deadlines={[deadline("hw1", -3, "late"), deadline("hw2", 2, "submitted")]} empty="none" showCourse />);
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual([
      "/currentCourses/c1/assignments/hw1",
      "/currentCourses/c1/assignments/hw2",
    ]);
    expect(screen.getByText("Late")).toBeInTheDocument();
    expect(screen.getByText("Submitted")).toBeInTheDocument();
    expect(screen.getByText("3 days overdue")).toHaveClass("text-red-500");
    expect(screen.getByText("due in 2 days")).toBeInTheDocument();
    expect(screen.getAllByText(/Algorithms/)).toHaveLength(2);
  });

  it("leaves out the course unless asked, and shows the empty message", () => {
    const { rerender } = render(<DeadlineList deadlines={[deadline("hw1", 1, "graded")]} empty="none" />);
    expect(screen.queryByText(/Algorithms/)).toBeNull();
    rerender(<DeadlineList deadlines={[]} empty="Nothing due" />);
    expect(screen.getByText("Nothing due")).toBeInTheDocument();
  });

  it("lets a long course name wrap inside the card", () => {
    const long = "IntroductionToProgrammingWithJavaScriptAndNode";
    render(<DeadlineList deadlines={[{ ...deadline("hw1", 2, "not started"), course: { _id: "c1", title: long } }]} empty="none" showCourse />);
    expect(screen.getByText(new RegExp(long))).toHaveClass("min-w-0", "[overflow-wrap:anywhere]");
  });
});
