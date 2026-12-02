import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import Quiz from "@/schema/quiz.types";
import api from "@/utils/axiosInstance";
import { toDueIso } from "@/utils/dueDate";
import QuizDetailsModal from "../QuizDetailsModal";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("@/context/CourseContext", () => ({
  useCourseContext: () => ({ course: { _id: "c1" }, currentModule: { _id: "m1" } }),
}));
jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { patch: jest.fn(), post: jest.fn() } }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));

const patch = api.patch as jest.Mock;
const post = api.post as jest.Mock;
const quiz = {
  _id: "q1", title: "Q", description: "", dueDate: "2026-12-11T11:59:59.999Z", weight: 10, timeLimit: null, released: false, total: 1,
} as unknown as Quiz;
const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
// The body of the one request sent.
const sent = async (mock: jest.Mock, path: string) => {
  await waitFor(() => expect(mock).toHaveBeenCalledTimes(1));
  expect(mock.mock.calls[0][0]).toBe(path);
  return mock.mock.calls[0][1];
};

beforeEach(() => {
  patch.mockResolvedValue({ data: { _id: "q1" } });
  post.mockResolvedValue({ data: { _id: "q1" } });
});

describe("QuizDetailsModal due date", () => {
  it("does not resend an untouched due date", async () => {
    render(<QuizDetailsModal quiz={quiz} closeModal={jest.fn()} />);
    type(/Quiz Description/, "new");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const body = await sent(patch, "/courses/c1/quizzes/q1");
    expect(body).not.toHaveProperty("dueDate");
    expect(body).toMatchObject({ description: "new" });
  });

  it("sends a changed due date", async () => {
    render(<QuizDetailsModal quiz={quiz} closeModal={jest.fn()} />);
    type(/Due Date/, "2026-12-20T10:30");
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect((await sent(patch, "/courses/c1/quizzes/q1")).dueDate).toBe(new Date("2026-12-20T10:30").toISOString());
  });

  it("clearing sends an empty due date", async () => {
    render(<QuizDetailsModal quiz={quiz} closeModal={jest.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Clear due date" }));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect((await sent(patch, "/courses/c1/quizzes/q1")).dueDate).toBe("");
  });

  it("create sends a typed due date", async () => {
    render(<QuizDetailsModal closeModal={jest.fn()} />);
    type(/Quiz Title/, "New quiz");
    type(/Due Date/, "2026-12-20T10:30");
    fireEvent.click(screen.getByRole("button", { name: "Add to Module" }));
    expect(await sent(post, "/courses/c1/quizzes")).toMatchObject({ dueDate: toDueIso("2026-12-20T10:30"), moduleId: "m1" });
  });
});
