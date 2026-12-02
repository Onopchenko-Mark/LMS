import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import QuestionEditor from "../QuestionEditor";

jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { patch: jest.fn() } }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { error: jest.fn(), success: jest.fn() } }));

const saved = (...prompts: string[]) => prompts.map((prompt) => ({ prompt, options: ["a", "b"], correct: 0, points: 1 }));
const mount = (prompts: string[], lock: string | null = null) =>
  render(<QuestionEditor url="/x" saved={saved(...prompts)} lock={lock} onSaved={jest.fn()} />);
// Whether each card's Move up / Move down button is enabled, in order.
const enabled = (name: string) => screen.getAllByRole("button", { name }).map((b) => !(b as HTMLButtonElement).disabled);
const prompts = () => screen.getAllByLabelText(/Prompt/).map((el) => (el as HTMLTextAreaElement).value);

describe("QuestionEditor move buttons", () => {
  it("disable Move up on the first question and Move down on the last", () => {
    mount(["P1", "P2", "P3"]);
    expect(enabled("Move up")).toEqual([false, true, true]);
    expect(enabled("Move down")).toEqual([true, true, false]);
  });

  it("disable both on a single question", () => {
    mount(["P1"]);
    expect([...enabled("Move up"), ...enabled("Move down")]).toEqual([false, false]);
  });

  it("follow the list after a reorder and an added question", () => {
    mount(["P1", "P2", "P3"]);
    fireEvent.click(screen.getAllByRole("button", { name: "Move down" })[0]);
    expect(prompts()).toEqual(["P2", "P1", "P3"]);
    expect(enabled("Move up")).toEqual([false, true, true]);
    fireEvent.click(screen.getByRole("button", { name: "Add question" }));
    expect(enabled("Move down")).toEqual([true, true, true, false]);
  });

  it("are not shown when the questions are locked", () => {
    mount(["P1", "P2"], "Students have started this quiz");
    expect(screen.queryAllByRole("button", { name: "Move up" })).toHaveLength(0);
  });
});
