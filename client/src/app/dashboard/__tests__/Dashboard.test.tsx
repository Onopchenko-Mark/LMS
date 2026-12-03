import { render, screen, within } from "@testing-library/react";
import useLoadCourses from "@/hooks/useLoadCourses";
import useDeadlines, { useToGrade } from "@/hooks/useDeadlines";
import type { Deadline, ToGrade } from "@/schema/deadline.types";
import DashboardPage from "../page";

jest.mock("@/hooks/useProtectedPage", () => () => null);
jest.mock("@/context/AuthContext", () => ({ useAuth: () => ({ user: { username: "sam" } }) }));
jest.mock("@/hooks/useLoadCourses", () => jest.fn());
jest.mock("@/hooks/useDeadlines", () => ({ __esModule: true, default: jest.fn(), useToGrade: jest.fn() }));

const due = new Date(Date.now() + 2 * 864e5 + 6e4).toISOString();
const course = { _id: "c1", title: "Intro" };
const studentItem: Deadline = { _id: "a1", kind: "assignment", title: "Essay", dueDate: due, course, url: "/currentCourses/c1/assignments/a1", role: "student", status: "submitted" };
const staffItem: Deadline = { _id: "q1", kind: "quiz", title: "Quiz 2", dueDate: due, course: { _id: "c2", title: "Taught" }, url: "/manageCourses/c2/quizzes/q1", role: "instructor" };
const toGradeItem: ToGrade = { _id: "a2", title: "Lab 1", dueDate: due, course: { _id: "c2", title: "Taught" }, url: "/manageCourses/c2/assignments/a2", role: "instructor", ungraded: 3, late: 1 };

function setup({ enrolled = [course], managing = [] as object[], deadlines = [studentItem] as Deadline[], toGrade = [] as ToGrade[] }) {
  (useLoadCourses as jest.Mock).mockImplementation(({ coursesType }) => ({
    courses: coursesType === "enrolled" ? enrolled : coursesType === "managing" ? managing : [],
    loadingCourses: false, failed: false, refetch: jest.fn(),
  }));
  (useDeadlines as jest.Mock).mockReturnValue({ deadlines, failed: false, retry: jest.fn() });
  (useToGrade as jest.Mock).mockReturnValue({ toGrade, failed: false, retry: jest.fn() });
  render(<DashboardPage />);
}
const section = (name: string) => screen.getByRole("heading", { name }).closest("section") as HTMLElement;
const hrefs = (el: HTMLElement) => within(el).queryAllByRole("link").map((a) => a.getAttribute("href"));

describe("Dashboard", () => {
  it("shows a student their own deadlines only", () => {
    setup({ deadlines: [studentItem] });
    expect(hrefs(section("Upcoming"))).toEqual(["/currentCourses/c1/assignments/a1"]);
    expect(screen.getByText("Submitted")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "To grade" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Teaching" })).toBeNull();
  });

  it("shows staff what to grade and their courses' deadlines, linked to the manage pages", () => {
    setup({ enrolled: [], managing: [{ ...course, _id: "c2", title: "Taught", role: "instructor" }], deadlines: [staffItem], toGrade: [toGradeItem] });
    expect(screen.queryByRole("heading", { name: "Upcoming" })).toBeNull();
    expect(hrefs(section("To grade"))).toEqual(["/manageCourses/c2/assignments/a2"]);
    expect(within(section("To grade")).getByText("3 to grade")).toBeInTheDocument();
    expect(within(section("To grade")).getByText("1 late")).toBeInTheDocument();
    expect(hrefs(section("Teaching"))).toEqual(["/manageCourses/c2/quizzes/q1"]);
  });

  it("shows the empty states for staff with nothing to grade or due", () => {
    setup({ enrolled: [], managing: [{ ...course, role: "ta" }], deadlines: [], toGrade: [] });
    expect(within(section("To grade")).getByText("Nothing to grade")).toBeInTheDocument();
    expect(within(section("Teaching")).getByText("Nothing due in the next 14 days")).toBeInTheDocument();
  });

  it("splits the deadlines of someone who both takes and teaches courses", () => {
    setup({ managing: [{ _id: "c2", title: "Taught", role: "instructor" }], deadlines: [studentItem, staffItem] });
    expect(hrefs(section("Upcoming"))).toEqual(["/currentCourses/c1/assignments/a1"]);
    expect(hrefs(section("Teaching"))).toEqual(["/manageCourses/c2/quizzes/q1"]);
  });
});
