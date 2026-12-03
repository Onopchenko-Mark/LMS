import { act, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { AxiosError, AxiosResponse } from "axios";
import Quiz from "@/schema/quiz.types";
import api from "@/utils/axiosInstance";
import TakeQuiz from "../TakeQuiz";

jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { post: jest.fn() } }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));

const post = api.post as jest.Mock;
const url = "/courses/c1/quizzes/q1";
const startedAt = "2026-12-01T10:00:00.000Z";
const quiz = { _id: "q1", title: "Quiz", timeLimit: 10, total: 2 } as unknown as Quiz;
const questions = [1, 2].map((n) => ({ prompt: `${n}?`, options: ["a", "b"], points: 1 }));
const offline = () => new AxiosError("Network Error", "ERR_NETWORK");
const status = (code: number) =>
  new AxiosError("failed", "ERR_BAD_RESPONSE", undefined, null, { status: code, data: { message: "failed" } } as AxiosResponse);
const flush = () => act(async () => {}); // let the POST settle
const advance = (ms: number) => act(async () => void jest.advanceTimersByTime(ms));
const submits = () => post.mock.calls.filter(([path]) => path === `${url}/submit`).length;

beforeEach(() => {
  jest.useFakeTimers();
  sessionStorage.clear();
});
afterEach(() => jest.useRealTimers());

// Mount with the device clock at `at`; 10:10:01 is expired but inside the grace, so it submits at once.
const mount = (at: string, skew = 0) => {
  jest.setSystemTime(new Date(at));
  const onDone = jest.fn();
  return { onDone, ...render(<TakeQuiz url={url} quiz={quiz} questions={questions} startedAt={startedAt} skew={skew} onDone={onDone} />) };
};

describe("TakeQuiz countdown on the server's clock", () => {
  it("a slow device clock still counts down from the limit and submits on time", async () => {
    post.mockResolvedValue({ data: {} });
    mount("2026-12-01T09:57:00.000Z", 3 * 6e4);
    expect(screen.getByText("10:00")).toBeInTheDocument();
    await advance(9 * 6e4 + 59e3);
    expect(submits()).toBe(0);
    await advance(2000);
    expect(submits()).toBe(1);
  });

  it("a fast device clock still shows the whole limit", () => {
    mount("2026-12-01T10:12:00.000Z", -12 * 6e4);
    expect(screen.getByText("10:00")).toBeInTheDocument();
    expect(submits()).toBe(0);
  });

  it("without skew an expired attempt shows Time is up and submits", async () => {
    post.mockResolvedValue({ data: {} });
    mount("2026-12-01T10:10:00.000Z");
    expect(screen.getByText("Time is up")).toBeInTheDocument();
    await flush();
    expect(submits()).toBe(1);
  });

  it("closes an open confirmation when time runs out", async () => {
    post.mockResolvedValue({ data: {} });
    mount("2026-12-01T10:09:58.000Z");
    fireEvent.click(screen.getByRole("button", { name: "Submit quiz" }));
    expect(screen.getByText("Submit quiz?")).toBeInTheDocument();
    await advance(3000);
    expect(screen.queryByText("Submit quiz?")).toBeNull();
    expect(submits()).toBe(1);
  });
});

describe("TakeQuiz auto-submit retry", () => {
  it.each([["a network error", offline()], ["a 5xx", status(503)]])("retries after %s until it goes through", async (_, error) => {
    post.mockRejectedValueOnce(error).mockResolvedValueOnce({ data: {} });
    const { onDone } = mount("2026-12-01T10:10:01.000Z");
    await flush();
    expect(post).toHaveBeenCalledWith(`${url}/submit`, { answers: [null, null] });
    expect(screen.getByRole("alert")).toHaveTextContent("Trying again...");
    await advance(5000);
    expect(post).toHaveBeenNthCalledWith(2, `${url}/submit`, { answers: [null, null] });
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem(`${url}:${startedAt}`)).toBeNull();
  });

  it("retries at once when the browser is back online", async () => {
    post.mockRejectedValueOnce(offline()).mockResolvedValueOnce({ data: {} });
    mount("2026-12-01T10:10:01.000Z");
    await flush();
    act(() => void window.dispatchEvent(new Event("online")));
    await flush();
    expect(submits()).toBe(2);
  });

  it("stops after a 409", async () => {
    post.mockRejectedValueOnce(offline()).mockRejectedValueOnce(status(409));
    const { onDone } = mount("2026-12-01T10:10:01.000Z");
    await flush();
    await advance(5000);
    expect(onDone).toHaveBeenCalledTimes(1);
    await advance(20000);
    expect(submits()).toBe(2);
  });

  it("does not retry past the grace window", async () => {
    post.mockRejectedValueOnce(offline());
    mount("2026-12-01T10:11:30.000Z");
    await flush();
    await advance(30000);
    expect(submits()).toBe(1);
    expect(screen.getByRole("alert")).toHaveTextContent("Press Submit quiz to try again.");
  });

  it("does not retry a failed manual submit before time is up", async () => {
    post.mockRejectedValueOnce(offline());
    mount("2026-12-01T10:05:00.000Z");
    fireEvent.click(screen.getByRole("button", { name: "Submit quiz" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    await flush();
    await advance(10000);
    expect(submits()).toBe(1);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("leaves no timer or listener behind on unmount", async () => {
    post.mockRejectedValueOnce(offline());
    const { unmount } = mount("2026-12-01T10:10:01.000Z");
    await flush();
    unmount();
    await advance(10000);
    window.dispatchEvent(new Event("online"));
    expect(submits()).toBe(1);
  });
});
