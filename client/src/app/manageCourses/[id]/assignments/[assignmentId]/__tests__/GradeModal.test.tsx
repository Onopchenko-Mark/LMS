import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import toast from "react-hot-toast";
import GradeModal from "../GradeModal";
import Assignment from "@/schema/assignment.types";
import Grade from "@/schema/grade.types";
import { User } from "@/schema/user.types";
import api from "@/utils/axiosInstance";

jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { patch: jest.fn() } }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { error: jest.fn(), success: jest.fn() } }));
jest.mock("@/components/Inputs/FileUpload", () => ({ __esModule: true, default: () => null }));

const assignment = { _id: "a1", total: 10, dueDate: null } as unknown as Assignment;
const student = { _id: "u1", username: "sam" } as User;
const grade = (fields: Partial<Grade> = {}) =>
  ({ _id: "s1", mark: -1, submissionFiles: [], submissionComments: "x", feedbackComments: [], feedbackFiles: [], ...fields }) as Grade;

const open = (submission: Grade | null) => {
  const onSaved = jest.fn();
  (api.patch as jest.Mock).mockImplementation(async () => ({ data: grade({ mark: -1 }) }));
  render(<GradeModal courseId="c1" assignment={assignment} row={{ student, submission }} onClose={jest.fn()} onSaved={onSaved} onView={jest.fn()} />);
  return onSaved;
};
const markField = () => screen.getByLabelText(/Mark \(out of 10\)/);
const save = async () => {
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(api.patch).toHaveBeenCalled());
  return (api.patch as jest.Mock).mock.calls[0][1] as FormData;
};

describe("GradeModal mark", () => {
  it("clearing a graded submission's mark sends \"\" and says the mark was removed", async () => {
    const onSaved = open(grade({ mark: 7 }));
    await userEvent.clear(markField());
    expect(screen.getByText(/Saving removes the mark/)).toBeInTheDocument();
    const form = await save();
    expect([form.has("mark"), form.get("mark")]).toEqual([true, ""]);
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ mark: -1 }));
    expect(toast.success).toHaveBeenCalledWith("Removed the mark for sam");
  });

  it("a blank mark on an ungraded submission is not sent", async () => {
    open(grade());
    await userEvent.type(screen.getByLabelText(/Feedback/), "notes");
    expect(screen.queryByText(/Saving removes the mark/)).not.toBeInTheDocument();
    expect((await save()).has("mark")).toBe(false);
    expect(toast.success).toHaveBeenCalledWith("Saved the grade for sam");
  });

  it("a changed mark is sent as typed", async () => {
    open(grade({ mark: 7 }));
    await userEvent.clear(markField());
    await userEvent.type(markField(), "8");
    expect(screen.queryByText(/Saving removes the mark/)).not.toBeInTheDocument();
    expect((await save()).get("mark")).toBe("8");
    expect(toast.success).toHaveBeenCalledWith("Saved the grade for sam");
  });

  it("with no submission, Save stays disabled while the mark is blank", () => {
    open(null);
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  });
});
