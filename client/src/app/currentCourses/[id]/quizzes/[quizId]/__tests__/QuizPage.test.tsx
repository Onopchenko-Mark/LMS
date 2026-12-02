import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { AxiosError, AxiosResponse } from "axios";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import QuizPage from "../page";

jest.mock("next/navigation", () => ({ useParams: () => ({ quizId: "q1" }) }));
jest.mock("@/context/CourseContext", () => ({
  useCourseContext: () => ({ course: { _id: "c1" }, role: "student", refreshDeadlines: jest.fn() }),
}));
jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() } }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));
jest.mock("@/utils/handleAxiosError", () => jest.fn());

const get = api.get as jest.Mock;
const post = api.post as jest.Mock;
const TIMED_OUT = "Time ran out before this attempt was submitted.";
const quiz = {
  _id: "q1", title: "Quiz 1", description: "", timeLimit: null, total: 2, weight: 0, released: false,
  dueDate: "2099-01-01T00:00:00.000Z", questions: [1, 2].map((n) => ({ prompt: `P${n}`, options: ["a", "b"], points: 1 })),
};
const open = { _id: "a1", startedAt: new Date().toISOString(), submittedAt: null, answers: [null, null], late: false };
const submitted = { ...open, submittedAt: "2026-12-01T10:05:00.000Z" };
const conflict = () =>
  new AxiosError("failed", "ERR_BAD_REQUEST", undefined, null, { status: 409, data: { message: "no" } } as AxiosResponse);

// The first load gets the quiz and `attempt`; every later load answers with `reload`.
const serve = (attempt: object, reload: () => Promise<unknown>) => {
  let loads = 0;
  get.mockImplementation((path: string) => {
    if (path.endsWith("/attempt")) return loads++ ? reload().then((data) => ({ data })) : Promise.resolve({ data: attempt });
    return Promise.resolve({ data: quiz });
  });
};
const submitQuiz = async () => {
  fireEvent.click(await screen.findByRole("button", { name: "Submit quiz" }));
  await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Submit" })));
};

describe("QuizPage after a submit", () => {
  it("shows the submitted attempt as soon as the submit succeeds", async () => {
    serve(open, () => new Promise(() => {}));
    post.mockResolvedValue({ data: submitted });
    render(<QuizPage />);
    await submitQuiz();
    expect(await screen.findByText(/^Submitted /)).toBeInTheDocument();
    expect(screen.queryByText(TIMED_OUT)).toBeNull();
    expect(screen.queryByRole("button", { name: "Submit quiz" })).toBeNull();
  });

  it("keeps Submitted when the reload fails", async () => {
    serve(open, () => Promise.reject(new Error("offline")));
    post.mockResolvedValue({ data: submitted });
    render(<QuizPage />);
    await submitQuiz();
    await waitFor(() => expect(handleAxiosError).toHaveBeenCalled());
    expect(screen.getByText(/^Submitted /)).toBeInTheDocument();
    expect(screen.queryByText(TIMED_OUT)).toBeNull();
  });

  it("shows a neutral state after a 409 until the reload returns", async () => {
    let answer: (value: unknown) => void = () => {};
    serve(open, () => new Promise((resolve) => (answer = resolve)));
    post.mockRejectedValue(conflict());
    render(<QuizPage />);
    await submitQuiz();
    expect(await screen.findByText("Checking your attempt...")).toBeInTheDocument();
    expect(screen.queryByText(TIMED_OUT)).toBeNull();
    await act(async () => answer(submitted));
    expect(screen.getByText(/^Submitted /)).toBeInTheDocument();
    expect(screen.queryByText("Checking your attempt...")).toBeNull();
  });

  it("shows Time ran out only when the server confirms it", async () => {
    serve(open, () => Promise.resolve(open));
    post.mockRejectedValue(conflict());
    render(<QuizPage />);
    await submitQuiz();
    expect(await screen.findByText(TIMED_OUT)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Submit quiz" })).toBeNull();
  });

  it("an already expired attempt shows Time ran out on load", async () => {
    const timed = { ...quiz, timeLimit: 1 };
    get.mockImplementation((path: string) =>
      Promise.resolve({ data: path.endsWith("/attempt") ? { ...open, startedAt: new Date(Date.now() - 5 * 6e4).toISOString() } : timed })
    );
    render(<QuizPage />);
    expect(await screen.findByText(TIMED_OUT)).toBeInTheDocument();
    expect(screen.queryByText("Checking your attempt...")).toBeNull();
    expect(post).not.toHaveBeenCalled();
  });
});
