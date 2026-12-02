import { render, screen } from "@testing-library/react";
import Activity from "@/schema/activity.types";
import { DeleteModuleModal } from "../CourseModule";

const of = (...types: Activity["type"][]) => types.map((type, i) => ({ type, content: { _id: String(i) } }) as Activity);
const open = (activities: Activity[]) =>
  render(<DeleteModuleModal moduleTitle="Week 1" activities={activities} closeModal={jest.fn()} deleteModule={jest.fn()} />);

describe("DeleteModuleModal", () => {
  it("says which quizzes and exercises are deleted with the module and that assignments stay", () => {
    open(of("Quiz", "Exercise", "Exercise", "Assignment"));
    expect(screen.getByText(/1 quiz \(with all student attempts\) and 2 exercises/)).toBeInTheDocument();
    expect(screen.getByText(/Assignments linked here are kept/)).toBeInTheDocument();
  });

  it("keeps the plain warning for a module without quizzes or exercises", () => {
    open(of("Assignment"));
    expect(screen.queryByText(/This also deletes/)).not.toBeInTheDocument();
    expect(screen.getByText(/This action cannot be undone!/)).toBeInTheDocument();
  });
});
