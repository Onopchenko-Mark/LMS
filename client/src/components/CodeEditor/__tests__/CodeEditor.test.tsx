import { render, screen } from "@testing-library/react";
import { useCourseContext } from "@/context/CourseContext";
import CodeEditor from "../CodeEditor";

const mockFetchExercise = jest.fn();
const mockEditor: { exercise: unknown } = { exercise: undefined };
jest.mock("next/navigation", () => ({ usePathname: () => "/currentCourses/c1/exercises/e1" }));
jest.mock("@/context/CourseContext", () => ({ useCourseContext: jest.fn() }));
jest.mock("../EditorContext", () => ({
  __esModule: true,
  default: () => ({ ...mockEditor, fetchExercise: mockFetchExercise }),
  EditorContextProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
// Keep Monaco out of the test
jest.mock("../EditorPanel", () => () => null);
jest.mock("../EditorNavigation", () => () => null);
jest.mock("../OutputPanel", () => () => null);

const show = (course: object | null, loadingCourse: boolean, exercise?: unknown) => {
  (useCourseContext as jest.Mock).mockReturnValue({ course, loadingCourse });
  mockEditor.exercise = exercise;
  render(<CodeEditor exerciseId="e1" />);
};
const intro = { _id: "c1", title: "Intro" };

describe("CodeEditor", () => {
  it("shows the course spinner while the course loads", () => {
    show(null, true);
    expect(screen.getByText("Loading course...")).toBeInTheDocument();
    expect(mockFetchExercise).not.toHaveBeenCalled();
  });

  it("shows the course error when the course failed to load", () => {
    show(null, false);
    expect(screen.getByText("Couldn't load course info")).toBeInTheDocument();
    expect(screen.queryByText("Loading course...")).toBeNull();
    expect(mockFetchExercise).not.toHaveBeenCalled();
  });

  it("loads the exercise once the course is there", () => {
    show(intro, false);
    expect(screen.getByText("Loading exercise...")).toBeInTheDocument();
    expect(mockFetchExercise).toHaveBeenCalledWith("c1", "e1");
  });

  it("keeps the editor mounted during a course refresh", () => {
    show(intro, true, { title: "Sum", language: "python" });
    expect(screen.getByText("Sum")).toBeInTheDocument();
    expect(screen.getByText(/Back to Intro/)).toBeInTheDocument();
    expect(screen.queryByText("Loading course...")).toBeNull();
  });

  it("shows the exercise error", () => {
    show(intro, false, null);
    expect(screen.getByText("Couldn't load exercise")).toBeInTheDocument();
  });
});
