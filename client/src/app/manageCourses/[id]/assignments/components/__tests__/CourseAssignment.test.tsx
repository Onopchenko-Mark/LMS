import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CourseAssignment from "../CourseAssignment";
import api from "@/utils/axiosInstance";
import Assignment from "@/schema/assignment.types";

const fetchCourse = jest.fn();
jest.mock("@/context/CourseContext", () => ({
  useCourseContext: () => ({ course: { _id: "c1" }, role: "instructor", fetchCourse }),
}));
jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { patch: jest.fn(), delete: jest.fn() } }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));
jest.mock("@/components/Files/FileView", () => function FileView() {
  return <p>file view</p>;
});
jest.mock("../AddFileButton", () => () => null);

const lab = {
  _id: "a1",
  title: "Lab 1",
  description: "Line one\nLine two",
  total: 100,
  weight: 20,
  dueDate: "2026-12-03T23:59:00.000Z",
  released: false,
  files: [{ _id: "f1", filename: "brief.pdf", contentType: "application/pdf", url: "" }],
} as unknown as Assignment;

const show = (overrides: Partial<Assignment> = {}) =>
  render(<CourseAssignment index={1} assignment={{ ...lab, ...overrides }} />);

describe("CourseAssignment read mode", () => {
  it("uses the singular for one point and keeps captions without labels", () => {
    const { container } = show({ total: 1 });
    expect(screen.getByText("1 point")).toBeInTheDocument();
    for (const caption of ["Points", "Weight", "Due Date"]) expect(screen.getByText(caption)).toBeInTheDocument();
    expect(container.querySelectorAll("label")).toHaveLength(0);
  });

  it("keeps the plural otherwise and shows N/A for an empty description", () => {
    show({ total: 10, description: "" });
    expect(screen.getByText("10 points")).toBeInTheDocument();
    expect(screen.getByText("N/A")).toHaveClass("whitespace-pre-wrap");
  });

  it("titles the delete confirmation 'Delete Assignment?'", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "trash" }));
    expect(screen.getByRole("heading", { name: "Delete Assignment?" }).parentElement).toHaveTextContent("Lab 1");
  });

  it("asks before deleting a file", async () => {
    (api.delete as jest.Mock).mockResolvedValue({});
    show();
    fireEvent.click(screen.getByRole("button", { name: "Delete brief.pdf" }));
    expect(screen.queryByText("file view")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Delete File?" }).parentElement).toHaveTextContent(/brief\.pdf.*Lab 1/);
    expect(api.delete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Delete File" }));
    await waitFor(() => expect(fetchCourse).toHaveBeenCalledWith("c1"));
    expect(api.delete).toHaveBeenCalledWith("/assignments/editFiles/c1/a1/f1");
  });
});

describe("CourseAssignment edit mode", () => {
  it("labels the inputs and edits the description in a textarea", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "edit" }));
    expect(screen.getByLabelText("Points")).toHaveValue(100);
    expect(screen.getByLabelText(/^Weight/)).toHaveValue(20);
    expect(screen.getByLabelText("Due Date")).toHaveAttribute("type", "datetime-local");
    const description = screen.getByLabelText("Description") as HTMLTextAreaElement;
    expect(description.tagName).toBe("TEXTAREA");
    expect(description.value).toBe("Line one\nLine two");
    for (const hint of ["Total points for this assignment", "(Percentage of total course grade)", "Optional, in your local time"])
      expect(screen.getByText(hint)).toBeInTheDocument();
  });

  it("saves the description with its line breaks", async () => {
    (api.patch as jest.Mock).mockResolvedValue({});
    show();
    fireEvent.click(screen.getByRole("button", { name: "edit" }));
    await userEvent.type(screen.getByLabelText("Description"), "!");
    await userEvent.clear(screen.getByLabelText("Points"));
    await userEvent.type(screen.getByLabelText("Points"), "50");
    fireEvent.click(screen.getByRole("button", { name: "check" }));
    await waitFor(() => expect(api.patch).toHaveBeenCalled());
    const [url, body] = (api.patch as jest.Mock).mock.calls[0];
    expect(url).toBe("/assignments/c1/a1");
    expect(body).toEqual({ title: "Lab 1", description: "Line one\nLine two!", total: 50, weight: 20 });
  });

  it("keeps the original description when only the title changes", async () => {
    (api.patch as jest.Mock).mockResolvedValue({});
    show();
    fireEvent.click(screen.getByRole("button", { name: "edit" }));
    fireEvent.change(screen.getByDisplayValue("Lab 1"), { target: { value: "Lab 2" } });
    fireEvent.click(screen.getByRole("button", { name: "check" }));
    await waitFor(() => expect(api.patch).toHaveBeenCalled());
    expect((api.patch as jest.Mock).mock.calls[0][1]).toMatchObject({ title: "Lab 2", description: "Line one\nLine two" });
  });

  it("undo restores the original multi-line description", async () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "edit" }));
    const field = screen.getByLabelText("Description") as HTMLTextAreaElement;
    await userEvent.type(field, "!");
    fireEvent.click(field.closest(".relative")!.querySelector(".absolute svg")!);
    expect(field.value).toBe("Line one\nLine two");
  });
});
