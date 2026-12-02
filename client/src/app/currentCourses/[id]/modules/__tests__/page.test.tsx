import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CourseModules from "../page";
import { useCourseContext } from "@/context/CourseContext";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";

jest.mock("@/context/CourseContext", () => ({ useCourseContext: jest.fn() }));
jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { get: jest.fn() } }));
jest.mock("@/utils/handleAxiosError", () => ({ __esModule: true, default: jest.fn() }));
jest.mock("@/components/Files/FileView", () => function FileView({ file }: { file: { filename: string } }) {
  return <p>Viewing {file.filename}</p>;
});

const get = api.get as jest.Mock;
const withCourse = (course: object | null, role: string | null = "student") =>
  (useCourseContext as jest.Mock).mockReturnValue({ course, role });

const past = new Date(Date.now() - 3 * 864e5).toISOString();
const longName = "lecture_03_recursion_and_dynamic_programming.pdf";
const mod = {
  _id: "m1",
  title: "Week 1",
  description: "Read chapter 4.\n\nThen do the practice set.",
  activities: [
    { type: "Quiz", content: { _id: "q1", title: "Quiz 1", description: "", dueDate: past } },
    { type: "Assignment", content: { _id: "a1", title: "Lab 1", description: "", dueDate: past } },
  ],
  files: [{ _id: "f1", filename: longName, contentType: "application/pdf", url: "/files/f1" }],
};
const grades = { items: [{ _id: "q1", status: "submitted" }, { _id: "a1", status: "missing" }], totals: {} };

// Modules for /modules/<id>, the grades for /grades/me.
const serve = (modules: object[] = [mod]) =>
  get.mockImplementation((url: string) =>
    Promise.resolve({ data: url.endsWith("/grades/me") ? grades : modules })
  );
const modulesCalls = () => get.mock.calls.filter(([url]) => url.startsWith("/modules/"));

describe("CourseModules", () => {
  it("fetches once per course id, not on every new course object", async () => {
    withCourse({ _id: "c1" });
    serve();
    const { rerender } = render(<CourseModules />);
    expect(screen.getByText("Loading modules...")).toBeInTheDocument();
    await screen.findByText("Week 1");

    withCourse({ _id: "c1", modules: [mod] });
    rerender(<CourseModules />);
    expect(screen.queryByText("Loading modules...")).toBeNull();
    await waitFor(() => expect(screen.getByText("Week 1")).toBeInTheDocument());
    expect(modulesCalls()).toEqual([["/modules/c1"]]);

    serve([{ ...mod, _id: "m2", title: "Other" }]);
    withCourse({ _id: "c2" });
    rerender(<CourseModules />);
    expect(screen.getByText("Loading modules...")).toBeInTheDocument();
    await screen.findByText("Other");
    expect(modulesCalls()).toEqual([["/modules/c1"], ["/modules/c2"]]);
  });

  it("sends nothing without a course and drops a response for a course it moved on from", async () => {
    withCourse(null);
    const { rerender } = render(<CourseModules />);
    expect(get).not.toHaveBeenCalled();

    let resolveOld: (value: object) => void = () => {};
    get.mockImplementation((url: string) =>
      url === "/modules/c1"
        ? new Promise((resolve) => (resolveOld = resolve))
        : Promise.resolve({ data: url.endsWith("/grades/me") ? grades : [{ ...mod, title: "Other" }] })
    );
    withCourse({ _id: "c1" });
    rerender(<CourseModules />);
    withCourse({ _id: "c2" });
    rerender(<CourseModules />);
    await screen.findByText("Other");
    await act(async () => resolveOld({ data: [mod] }));
    expect(screen.getByText("Other")).toBeInTheDocument();
    expect(screen.queryByText("Week 1")).toBeNull();
  });

  it("makes tiles links and buttons, and toggles a module from the keyboard", async () => {
    const user = userEvent.setup();
    withCourse({ _id: "c1" });
    serve();
    const { container } = render(<CourseModules />);
    const quiz = await screen.findByRole("link", { name: /Quiz 1/ });
    expect(quiz).toHaveAttribute("href", "/currentCourses/c1/quizzes/q1");
    expect(screen.getByRole("link", { name: /Lab 1/ })).toHaveAttribute("href", "/currentCourses/c1/assignments/a1");

    // Tab order follows the page: the module toggle, its activities, then its files
    const toggle = screen.getByRole("button", { name: "Week 1" });
    await user.tab();
    expect(toggle).toHaveFocus();
    await user.tab();
    expect(quiz).toHaveFocus();
    await user.tab();
    await user.tab();
    const file = screen.getByRole("button", { name: longName });
    expect(file).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(screen.getByText(`Viewing ${longName}`)).toBeInTheDocument();

    // Open shows a down chevron, closed an up one
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(container.querySelector("svg.lucide-chevron-down")).not.toBeNull();
    toggle.focus();
    await user.keyboard("{Enter}");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: /Quiz 1/ })).toBeNull();
    expect(container.querySelector("svg.lucide-chevron-up")).not.toBeNull();
    await user.keyboard(" ");
    expect(screen.getByRole("link", { name: /Quiz 1/ })).toBeInTheDocument();
  });

  it("keeps line breaks and lets long names wrap", async () => {
    withCourse({ _id: "c1" });
    serve();
    render(<CourseModules />);
    const description = await screen.findByText((_, el) => el?.textContent === mod.description && el.tagName === "DIV");
    expect(description).toHaveClass("whitespace-pre-wrap", "break-words");
    const name = screen.getAllByText(longName)[0];
    expect(name).toHaveClass("[overflow-wrap:anywhere]");
    expect(name.closest("button")).toHaveClass("min-w-0", "max-w-full");
  });

  it("shows a student's status on past work instead of overdue", async () => {
    withCourse({ _id: "c1" });
    serve();
    render(<CourseModules />);
    expect(await screen.findByText("Submitted")).toBeInTheDocument();
    expect(screen.getByText("3 days overdue")).toBeInTheDocument();
  });

  it("does not ask staff for grades and says when work was due", async () => {
    withCourse({ _id: "c1" }, "ta");
    serve();
    render(<CourseModules />);
    expect(await screen.findAllByText("was due 3 days ago")).toHaveLength(2);
    expect(get.mock.calls.map(([url]) => url)).toEqual(["/modules/c1"]);
  });

  it("falls back quietly when the grades fail", async () => {
    withCourse({ _id: "c1" });
    get.mockImplementation((url: string) =>
      url.endsWith("/grades/me") ? Promise.reject(new Error("403")) : Promise.resolve({ data: [mod] })
    );
    render(<CourseModules />);
    expect(await screen.findAllByText("was due 3 days ago")).toHaveLength(2);
    expect(handleAxiosError).not.toHaveBeenCalled();
  });

  it("skips an activity whose item was deleted and hides an empty Activities label", async () => {
    withCourse({ _id: "c1" });
    serve([{ ...mod, activities: [{ type: "Assignment", content: null }, mod.activities[0]] }]);
    const { unmount } = render(<CourseModules />);
    expect(await screen.findByText("Quiz 1")).toBeInTheDocument();
    expect(screen.getByText("Activities")).toBeInTheDocument();
    unmount();

    serve([{ ...mod, activities: [{ type: "Assignment", content: null }] }]);
    render(<CourseModules />);
    expect(await screen.findByText("Week 1")).toBeInTheDocument();
    expect(screen.queryByText("Activities")).not.toBeInTheDocument();
  });

  it("shows a load error instead of an empty list and retries", async () => {
    withCourse({ _id: "c1" });
    get.mockRejectedValueOnce(new Error("500"));
    serve();
    render(<CourseModules />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load the modules.");
    expect(screen.queryByText("No modules yet")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Week 1")).toBeInTheDocument();
  });
});
