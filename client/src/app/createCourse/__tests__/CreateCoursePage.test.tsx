import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import toast from "react-hot-toast";
import api from "@/utils/axiosInstance";
import CreateCoursePage from "../page";

const replace = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
jest.mock("@/hooks/useProtectedPage", () => () => null);
jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { post: jest.fn() } }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));

const post = api.post as jest.Mock;
const submit = () => fireEvent.click(screen.getByRole("button", { name: "Next: Create Material" }));
const price = () => screen.getByLabelText(/Price/) as HTMLInputElement;
const toggle = () => fireEvent.click(screen.getByRole("switch", { name: "This course has start and end dates?" }));

const input = () => screen.getByPlaceholderText("Prerequisite Name") as HTMLInputElement;
const add = (...texts: string[]) => {
  for (const text of texts) {
    fireEvent.change(input(), { target: { value: text } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
  }
};
const chips = () => screen.queryAllByTestId("adder-object").map((chip) => chip.textContent);

beforeEach(() => {
  jest.clearAllMocks();
  post.mockResolvedValue({ data: { _id: "c1", title: "T" } });
});

describe("CreateCoursePage", () => {
  it("sends one request on a double click and stays disabled after success", async () => {
    let resolve: (value: unknown) => void = () => {};
    post.mockReturnValue(new Promise((r) => (resolve = r)));
    render(<CreateCoursePage />);
    submit();
    fireEvent.click(screen.getByRole("button", { name: "Creating..." }));
    expect(post).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Creating..." })).toBeDisabled();
    resolve({ data: { _id: "c1", title: "T" } });
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/manageCourses/c1/modules"));
    expect(replace).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Creating..." })).toBeDisabled();
  });

  it("re-enables the button after a failure", async () => {
    post.mockRejectedValueOnce(new Error("x"));
    render(<CreateCoursePage />);
    fireEvent.change(screen.getByPlaceholderText("Course Title"), { target: { value: "T" } });
    submit();
    await waitFor(() => expect(screen.getByRole("button", { name: "Next: Create Material" })).toBeEnabled());
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();
    expect(screen.getByPlaceholderText("Course Title")).toHaveValue("T");
    submit();
    expect(post).toHaveBeenCalledTimes(2);
  });

  it("accepts any non-negative price and binds the raw value", () => {
    render(<CreateCoursePage />);
    expect(price()).toHaveValue(null);
    expect(price()).toHaveAttribute("placeholder", "Free");
    fireEvent.change(price(), { target: { value: "0.99" } });
    expect(price()).toHaveValue(0.99);
    expect(screen.getByText("$0.99")).toBeInTheDocument();
    fireEvent.change(price(), { target: { value: "0" } });
    expect(price()).toHaveValue(0);
    fireEvent.change(price(), { target: { value: "5" } });
    fireEvent.change(price(), { target: { value: "-1" } });
    expect(price()).toHaveValue(5);
  });

  it.each([
    [false, { startDate: "", endDate: "" }],
    [true, { startDate: "2026-01-10", endDate: "2026-04-30" }],
  ])("with the dates toggle on: %p, sends %p", async (on, dates) => {
    render(<CreateCoursePage />);
    toggle();
    fireEvent.change(screen.getByLabelText("Start Date"), { target: { value: "2026-01-10" } });
    fireEvent.change(screen.getByLabelText("End Date"), { target: { value: "2026-04-30" } });
    if (!on) toggle();
    submit();
    await waitFor(() => expect(post).toHaveBeenCalledWith("/courses/", expect.objectContaining(dates)));
  });

  it("stacks the form and the preview below lg", () => {
    render(<CreateCoursePage />);
    const grid = screen.getByRole("button", { name: "Next: Create Material" }).closest("form")!.parentElement!;
    const classes = grid.className.split(" ");
    expect(classes).toEqual(expect.arrayContaining(["grid-cols-1", "lg:grid-cols-[2fr_1fr_2fr]"]));
    expect(classes).not.toContain("grid-cols-[2fr_1fr_2fr]");
    expect(grid.children[1].className.split(" ")).toEqual(expect.arrayContaining(["hidden", "lg:block"]));
  });
});

describe("CreateCoursePage prerequisites", () => {
  beforeEach(() => render(<CreateCoursePage />));

  it("trims, skips blanks and duplicates, and clears the input after adding", () => {
    add("React");
    expect(input().value).toBe("");
    add("React", " React ", "   ", " Vue ");
    expect(chips()).toEqual(["React", "Vue"]);
  });

  it("accepts names that are array keys", () => {
    add("length", "map", "Python", "0", "1", "constructor");
    expect(chips()).toEqual(["length", "map", "Python", "0", "1", "constructor"]);
  });

  it("stops at 10 prerequisites and limits each to 30 characters", () => {
    add(...Array.from({ length: 12 }, (_, i) => `p${i}`));
    expect(chips()).toHaveLength(10);
    expect(input().maxLength).toBe(30);
  });

  it("submits deduplicated prerequisites", () => {
    add("React", "React");
    fireEvent.change(screen.getByPlaceholderText("Course Title"), { target: { value: "T" } });
    submit();
    expect(post).toHaveBeenCalledWith("/courses/", expect.objectContaining({ prerequisites: ["React"] }));
  });
});
