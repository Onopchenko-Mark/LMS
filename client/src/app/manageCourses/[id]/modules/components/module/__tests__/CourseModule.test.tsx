import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import toast from "react-hot-toast";
import CourseModule from "../CourseModule";
import { useCourseContext } from "@/context/CourseContext";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import Module from "@/schema/module.types";

const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
jest.mock("@/context/CourseContext", () => ({ useCourseContext: jest.fn() }));
jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { patch: jest.fn(), delete: jest.fn() } }));
jest.mock("@/utils/handleAxiosError", () => ({ __esModule: true, default: jest.fn() }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));
jest.mock("@/components/Files/FileView", () => function FileView() {
  return <p>file view</p>;
});
jest.mock("../../material/AddActivityButton", () => () => null);
jest.mock("../../material/AddFileButton", () => () => null);
jest.mock("../../material/modals/AddExerciseModal", () => () => null);
jest.mock("../../material/modals/QuizDetailsModal", () => () => null);

const fetchCourse = jest.fn();
const updateCourseModule = jest.fn().mockResolvedValue(undefined);
const as = (role: string) =>
  (useCourseContext as jest.Mock).mockReturnValue({
    course: { _id: "c1" }, role, currentModule: null, setCurrentModule: jest.fn(), fetchCourse, updateCourseModule,
  });

const week = {
  _id: "m1",
  title: "Week 1",
  description: "A\nB",
  activities: [
    { type: "Quiz", content: { _id: "q1", title: "Quiz 1" } },
    { type: "Exercise", content: { _id: "e1", title: "Loops" } },
  ],
  files: [{ _id: "f1", filename: "notes.pdf", contentType: "application/pdf", url: "" }],
} as unknown as Module;

const show = () => render(<CourseModule index={1} module={week} />);

beforeEach(() => as("instructor"));

describe("CourseModule editing", () => {
  it("edits the description in a textarea and keeps its line breaks", async () => {
    (api.patch as jest.Mock).mockResolvedValue({ data: {} });
    const { container } = show();
    fireEvent.click(screen.getByRole("button", { name: "edit" }));
    const field = container.querySelector("[name=description-1]") as HTMLTextAreaElement;
    expect(field.tagName).toBe("TEXTAREA");
    expect(field.value).toBe("A\nB");
    await userEvent.type(field, "x");
    fireEvent.click(screen.getByRole("button", { name: "check" }));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(api.patch).toHaveBeenCalledWith("/modules/c1/m1", { title: "Week 1", description: "A\nBx" });
    expect(fetchCourse).toHaveBeenCalledWith("c1");
  });

  it("undo restores the original multi-line description", async () => {
    const { container } = show();
    fireEvent.click(screen.getByRole("button", { name: "edit" }));
    const field = container.querySelector("[name=description-1]") as HTMLTextAreaElement;
    await userEvent.type(field, "x");
    fireEvent.click(field.closest(".relative")!.querySelector(".absolute svg")!);
    expect(field.value).toBe("A\nB");
  });

  it("drops rejected values after a failed save", async () => {
    (api.patch as jest.Mock).mockRejectedValue(new Error("Missing module title"));
    show();
    fireEvent.click(screen.getByRole("button", { name: "edit" }));
    fireEvent.change(screen.getByDisplayValue("Week 1"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "check" }));
    await waitFor(() => expect(handleAxiosError).toHaveBeenCalledTimes(1));
    expect(screen.getByRole("heading", { name: "Week 1" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "edit" }));
    expect(screen.getByDisplayValue("Week 1")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "check" }));
    expect(api.patch).toHaveBeenCalledTimes(1);
  });

  it("sends nothing when nothing changed", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "edit" }));
    fireEvent.click(screen.getByRole("button", { name: "check" }));
    expect(api.patch).not.toHaveBeenCalled();
  });
});

describe("CourseModule material deletes", () => {
  it("asks before deleting a quiz, and cancel sends nothing", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "Delete Quiz 1" }));
    expect(push).not.toHaveBeenCalled();
    const dialog = screen.getByRole("heading", { name: "Delete Quiz?" }).parentElement!;
    expect(dialog).toHaveTextContent(/Quiz 1.*attempt and score.*cannot be undone/);
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText("Delete Quiz?")).not.toBeInTheDocument();
    expect(api.delete).not.toHaveBeenCalled();
  });

  it("deletes a confirmed quiz once", async () => {
    (api.delete as jest.Mock).mockResolvedValue({});
    show();
    fireEvent.click(screen.getByRole("button", { name: "Delete Quiz 1" }));
    await userEvent.dblClick(screen.getByRole("button", { name: "Delete Quiz" }));
    await waitFor(() => expect(screen.queryByText("Delete Quiz?")).not.toBeInTheDocument());
    expect(api.delete).toHaveBeenCalledTimes(1);
    expect(api.delete).toHaveBeenCalledWith("/courses/c1/quizzes/q1");
    expect(updateCourseModule).toHaveBeenCalledWith("m1");
    expect(toast.success).toHaveBeenCalledWith('Quiz "Quiz 1" deleted');
  });

  it("says an exercise leaves the whole course", async () => {
    (api.delete as jest.Mock).mockResolvedValue({});
    show();
    fireEvent.click(screen.getByRole("button", { name: "Delete Loops" }));
    expect(screen.getByText(/deletes the exercise from the course/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete Exercise" }));
    await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/courses/c1/exercises/e1"));
  });

  it("asks before deleting a file", async () => {
    (api.delete as jest.Mock).mockResolvedValue({});
    show();
    fireEvent.click(screen.getByRole("button", { name: "Delete notes.pdf" }));
    expect(screen.queryByText("file view")).not.toBeInTheDocument();
    expect(api.delete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Delete File" }));
    await waitFor(() => expect(fetchCourse).toHaveBeenCalledWith("c1"));
    expect(api.delete).toHaveBeenCalledWith("/modules/editFiles/c1/m1/f1");
  });

  it("shows no delete control to a TA", () => {
    as("ta");
    show();
    expect(screen.queryByRole("button", { name: /^Delete / })).not.toBeInTheDocument();
  });
});
