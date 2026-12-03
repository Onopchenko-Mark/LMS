import { render, screen } from "@testing-library/react";
import DeadlineList, { ToGradeList } from "../DeadlineList";
import type { Deadline, DeadlineStatus, ToGrade } from "@/schema/deadline.types";

const day = 864e5;
const inDays = (dueIn: number) => new Date(Date.now() + dueIn * day + Math.sign(dueIn) * 6e4).toISOString(); // a minute of slack
const deadline = (title: string, dueIn: number, status: DeadlineStatus): Deadline => ({
  _id: title,
  kind: "assignment",
  title,
  dueDate: inDays(dueIn),
  course: { _id: "c1", title: "Algorithms" },
  url: `/currentCourses/c1/assignments/${title}`,
  role: "student",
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

  it("shows staff deadlines without a status chip", () => {
    const { _id, kind, title, dueDate, course } = deadline("hw1", 2, "not started");
    render(<DeadlineList deadlines={[{ _id, kind, title, dueDate, course, url: "/manageCourses/c1/assignments/hw1", role: "ta" }]} empty="none" />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/manageCourses/c1/assignments/hw1");
    expect(screen.queryByText("Not started")).toBeNull();
  });
});

describe("ToGradeList", () => {
  const item = (title: string, dueIn: number | null, ungraded: number, late: number): ToGrade => ({
    _id: title,
    title,
    dueDate: dueIn === null ? null : inDays(dueIn),
    course: { _id: "c1", title: "Algorithms" },
    url: `/manageCourses/c1/assignments/${title}`,
    role: "instructor",
    ungraded,
    late,
  });

  it("links each assignment with its counts; past due reads as when it was due, not overdue", () => {
    render(<ToGradeList items={[item("hw1", 2, 3, 0), item("hw2", -3, 2, 1), item("hw3", null, 1, 0)]} empty="none" showCourse />);
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual([
      "/manageCourses/c1/assignments/hw1",
      "/manageCourses/c1/assignments/hw2",
      "/manageCourses/c1/assignments/hw3",
    ]);
    expect(screen.getByText("3 to grade")).toBeInTheDocument();
    expect(screen.getAllByText(/late$/)).toHaveLength(1);
    expect(screen.getByText("1 late")).toHaveClass("text-red-600");
    expect(screen.getByText("was due 3 days ago")).not.toHaveClass("text-red-500");
    expect(screen.getByText("no due date")).toBeInTheDocument();
    expect(screen.getAllByText(/^Algorithms -/)).toHaveLength(3);
  });

  it("leaves the course out unless showCourse is set", () => {
    render(<ToGradeList items={[item("hw1", 2, 1, 0)]} empty="none" />);
    expect(screen.queryByText(/Algorithms/)).toBeNull();
  });

  it("shows the empty message", () => {
    render(<ToGradeList items={[]} empty="Nothing to grade" />);
    expect(screen.getByText("Nothing to grade")).toBeInTheDocument();
  });
});
