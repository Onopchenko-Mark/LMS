import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import toast from "react-hot-toast";
import api from "@/utils/axiosInstance";
import { useCourseContext } from "@/context/CourseContext";
import Layout from "../layout";
import MyGradesPage from "../grades/page";
import CourseModules from "../modules/page";
import CourseAssignments from "../assignments/page";

let pathname = "/currentCourses/c1/modules";
jest.mock("next/navigation", () => ({
  useParams: () => ({ id: "c1" }),
  usePathname: () => pathname,
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));
jest.mock("@/context/CourseContext", () => ({
  CourseContextProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useCourseContext: jest.fn(),
}));
jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { error: jest.fn(), success: jest.fn() } }));
jest.mock("../CourseNav", () => function CourseNav() {
  return <nav>course nav</nav>;
});
jest.mock("@/hooks/useDeadlines", () => () => ({ deadlines: [], failed: false, retry: jest.fn() }));

const get = api.get as jest.Mock;
const post = api.post as jest.Mock;
const fetchCourse = jest.fn();
const course = { _id: "c1", title: "Algorithms" }; // one object: the modules page reloads when it changes
const inCourse = (role: string | null, extra = {}) =>
  (useCourseContext as jest.Mock).mockReturnValue({ course, role, loadingCourse: false, fetchCourse, deadlinesVersion: 0, ...extra });
const down = new Error("Network Error");

beforeEach(() => inCourse("student"));

describe("student course layout", () => {
  const renderLayout = () => render(<Layout><p>tab content</p></Layout>);

  it("offers a non-member the course instead of empty tabs", () => {
    inCourse(null);
    renderLayout();
    expect(screen.getByText("You are not enrolled in this course.")).toBeInTheDocument();
    expect(screen.getByText("Algorithms")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Explore courses" })).toHaveAttribute("href", "/exploreCourses");
    expect(screen.queryByText("tab content")).toBeNull();
    expect(screen.queryByText("course nav")).toBeNull();
  });

  it("guards the exercise route too", () => {
    inCourse(null);
    pathname = "/currentCourses/c1/exercises/e1";
    renderLayout();
    pathname = "/currentCourses/c1/modules";
    expect(screen.getByText("You are not enrolled in this course.")).toBeInTheDocument();
    expect(screen.queryByText("tab content")).toBeNull();
  });

  it("joins and reloads the course", async () => {
    inCourse(null);
    post.mockResolvedValue({});
    renderLayout();
    fireEvent.click(screen.getByRole("button", { name: "Join course" }));
    await waitFor(() => expect(fetchCourse).toHaveBeenCalledWith("c1"));
    expect(post).toHaveBeenCalledWith("/courses/c1/join");
    expect(toast.success).toHaveBeenCalled();
  });

  it("stays on the join screen when joining fails", async () => {
    inCourse(null);
    post.mockRejectedValue(down);
    renderLayout();
    fireEvent.click(screen.getByRole("button", { name: "Join course" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(fetchCourse).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Join course" })).toBeEnabled();
  });

  it("shows members the course as before", () => {
    renderLayout();
    expect(screen.getByText("tab content")).toBeInTheDocument();
    expect(screen.getByText("course nav")).toBeInTheDocument();
    expect(screen.queryByText("You are not enrolled in this course.")).toBeNull();
  });

  it("still reports a course that did not load", () => {
    inCourse(null, { course: null });
    renderLayout();
    expect(screen.getByText("Couldn't load course info")).toBeInTheDocument();
  });
});

describe("student tabs that fail to load", () => {
  it("grades: no made-up totals, and a retry that loads them", async () => {
    get.mockRejectedValueOnce(down).mockResolvedValueOnce({
      data: { items: [{ _id: "i1", title: "HW1", kind: "assignment", weight: 40, status: "graded", mark: 1, total: 1 }], totals: { currentGrade: 80, finalSoFar: 40 } },
    });
    render(<MyGradesPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load your grades.");
    expect(screen.queryByText("0.0 / 100")).toBeNull();
    expect(screen.queryByText("No graded work yet")).toBeNull();
    expect(toast.error).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("40.0 / 100")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("grades: a real empty result is still the empty state", async () => {
    get.mockResolvedValue({ data: { items: [], totals: { currentGrade: null, finalSoFar: 0 } } });
    render(<MyGradesPage />);
    expect(await screen.findByText("No graded work yet")).toBeInTheDocument();
  });

  it("modules: an error, not 'No modules yet'", async () => {
    // A student's modules come with their grades
    get.mockImplementation((url: string) => Promise.resolve({ data: url.endsWith("/grades/me") ? { items: [] } : [] }));
    get.mockRejectedValueOnce(down);
    render(<CourseModules />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load the modules.");
    expect(screen.queryByText("No modules yet")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("No modules yet")).toBeInTheDocument();
  });

  it("assignments: an error, not 'No assignments yet'", async () => {
    get.mockRejectedValueOnce(down).mockResolvedValueOnce({ data: [] });
    render(<CourseAssignments />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load the assignments.");
    expect(screen.queryByText("No assignments yet")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("No assignments yet")).toBeInTheDocument();
  });
});
