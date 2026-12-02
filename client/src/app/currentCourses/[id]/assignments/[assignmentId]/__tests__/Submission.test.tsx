import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Submission from "../Submission";
import Assignment from "@/schema/assignment.types";
import { OwnSubmission } from "@/schema/grade.types";
import api from "@/utils/axiosInstance";

jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), delete: jest.fn() } }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { error: jest.fn(), success: jest.fn() } }));
jest.mock("@/context/CourseContext", () => ({ useCourseContext: () => ({ refreshDeadlines: jest.fn() }) }));
jest.mock("@/components/Inputs/FileUpload", () => ({ __esModule: true, default: () => null }));

const PAST = "2020-01-01T00:00:00Z";
const FUTURE = "2999-01-01T00:00:00Z";
const file = { _id: "f1", filename: "work.txt", contentType: "text/plain", url: "/files/f1" };
const notes = { _id: "f2", filename: "notes.txt", contentType: "text/plain", url: "/files/f2" };
const comment = { _id: "c1", comment: "Please cite your sources", date: "2026-01-01T00:00:00Z" };
const own = (fields: Partial<OwnSubmission> = {}) =>
  ({ _id: "s1", submissionFiles: [file], submissionComments: "", submissionDate: "2026-01-01T00:00:00Z", late: false, locked: false, ...fields }) as OwnSubmission;
const empty = { submissionFiles: [], submissionComments: "" };

const show = async (submission: OwnSubmission | null, dueDate = FUTURE) => {
  if (submission) (api.get as jest.Mock).mockResolvedValue({ data: submission });
  else (api.get as jest.Mock).mockRejectedValue({ isAxiosError: true, response: { status: 404 } });
  const onView = jest.fn();
  render(<Submission courseId="c1" assignment={{ _id: "a1", total: 10, dueDate } as Assignment} onView={onView} />);
  await waitFor(() => expect(screen.queryByText("Loading your submission...")).not.toBeInTheDocument());
  return onView;
};
const chip = (status: string) => screen.getByText(status, { selector: "span" });

describe("Submission status chip", () => {
  it.each([
    [own(), FUTURE, "Submitted", "bg-green-100 text-green-700"],
    [own({ late: true }), FUTURE, "Submitted late", "bg-amber-100 text-amber-800"],
    [own({ mark: 8, locked: true }), FUTURE, "Graded", "bg-purple-100 text-lms-purple-600"],
    [null, PAST, "Not submitted", "bg-red-100 text-red-700"],
    [null, FUTURE, "Not submitted", "bg-lms-black-100 text-lms-black-600"],
  ])("%#: %s", async (submission, due, status, classes) => {
    await show(submission, due);
    expect(chip(status)).toHaveClass(...classes.split(" "));
    expect(chip(status)).not.toHaveClass("text-lms-white");
  });
});

describe("Submission feedback", () => {
  it("shows released feedback without a mark above the resubmit form", async () => {
    await show(own({ mark: -1, feedbackComments: [comment], feedbackFiles: [] }));
    expect(screen.getByText("Feedback")).toBeInTheDocument();
    expect(screen.getByText(/Please cite your sources/)).toBeInTheDocument();
    expect(chip("Submitted")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resubmit" })).toBeInTheDocument();
    expect(screen.queryByText(/Mark:/)).not.toBeInTheDocument();
  });

  it("feedback files alone open in the viewer", async () => {
    const onView = await show(own({ mark: -1, feedbackComments: [], feedbackFiles: [notes] }));
    await userEvent.click(screen.getByRole("button", { name: "notes.txt" }));
    expect(onView).toHaveBeenCalledWith(notes);
  });

  it("a graded submission shows the mark and feedback without a separate heading or form", async () => {
    await show(own({ mark: 8, locked: true, feedbackComments: [comment], feedbackFiles: [notes] }));
    expect(screen.getByText("Mark: 8 / 10")).toBeInTheDocument();
    expect(screen.getByText(/Please cite your sources/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "notes.txt" })).toBeInTheDocument();
    expect(screen.queryByText("Feedback")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Resubmit" })).not.toBeInTheDocument();
  });

  it("no feedback block before release", async () => {
    await show(own({ locked: true }));
    expect(screen.getByText(/Your submission is being graded/)).toBeInTheDocument();
    expect(screen.queryByText("Feedback")).not.toBeInTheDocument();
  });

  it("empty feedback arrays render no block", async () => {
    await show(own({ mark: -1, feedbackComments: [], feedbackFiles: [] }));
    expect(screen.queryByText("Feedback")).not.toBeInTheDocument();
  });
});

describe("Submission without work (no files, no comment)", () => {
  it("unlocked and past due: not submitted, overdue, and a first Submit form", async () => {
    await show(own(empty), PAST);
    expect(chip("Not submitted")).toHaveClass("bg-red-100");
    expect(screen.getByText(/You can still submit it/)).toBeInTheDocument();
    expect(screen.queryByText(/^Submitted /)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Submit" })).toBeInTheDocument();
    expect(screen.queryByText(/New files are added/)).not.toBeInTheDocument();
  });

  it("locked before release: says nothing was handed in, no form or overdue warning", async () => {
    await show(own({ ...empty, locked: true }), PAST);
    expect(chip("Not submitted")).toBeInTheDocument();
    expect(screen.getByText(/You did not hand in work for this assignment/)).toBeInTheDocument();
    expect(screen.queryByText(/being graded/)).not.toBeInTheDocument();
    expect(screen.queryByText(/You can still submit it/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Submit" })).not.toBeInTheDocument();
  });

  it("a released mark reads Graded without a submitted date", async () => {
    await show(own({ ...empty, mark: 0, locked: true }));
    expect(chip("Graded")).toBeInTheDocument();
    expect(screen.getByText("Mark: 0 / 10")).toBeInTheDocument();
    expect(screen.queryByText(/^Submitted /)).not.toBeInTheDocument();
  });

  it("removing the last file reads not submitted; submitting again patches the same submission", async () => {
    jest.spyOn(window, "confirm").mockReturnValue(true);
    (api.delete as jest.Mock).mockResolvedValue({});
    (api.patch as jest.Mock).mockResolvedValue({ data: own({ submissionFiles: [], submissionComments: "here", late: true }) });
    await show(own(), PAST);
    expect(chip("Submitted")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Remove work.txt" }));
    expect(chip("Not submitted")).toBeInTheDocument();
    expect(screen.getByText(/You can still submit it/)).toBeInTheDocument();
    await userEvent.type(screen.getByRole("textbox"), "here");
    await userEvent.click(screen.getByRole("button", { name: "Submit" }));
    await waitFor(() => expect(chip("Submitted late")).toBeInTheDocument());
    expect((api.patch as jest.Mock).mock.calls[0][0]).toBe("/assignments/submit/c1/a1/s1");
    expect(api.post).not.toHaveBeenCalled();
  });

  it("regression: work due later shows the date line, Resubmit and the add-files hint", async () => {
    await show(own());
    expect(screen.getByText(/^Submitted /)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resubmit" })).toBeInTheDocument();
    expect(screen.getByText(/New files are added/)).toBeInTheDocument();
  });
});
