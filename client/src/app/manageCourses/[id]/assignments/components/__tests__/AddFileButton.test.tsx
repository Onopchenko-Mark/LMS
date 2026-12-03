import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import toast from "react-hot-toast";
import Assignment from "@/schema/assignment.types";
import { uploadFilesToAssignment } from "@/app/manageCourses/services/assignmentService";
import AddFileButton from "../AddFileButton";

let mockPicked = 1;
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { error: jest.fn(), success: jest.fn() } }));
jest.mock("@/app/manageCourses/services/assignmentService", () => ({ uploadFilesToAssignment: jest.fn() }));
jest.mock("@/context/CourseContext", () => ({
  useCourseContext: () => ({ course: { _id: "c1" }, fetchCourse: jest.fn() }),
}));
jest.mock("@/components/Inputs/FileUpload", () => ({
  __esModule: true,
  MAX_UPLOAD_FILES: 5,
  default: ({ setFiles }: { setFiles: (f: File[]) => void }) => (
    <button
      type="button"
      onClick={() => setFiles(Array.from({ length: mockPicked }, (_, i) => new File(["x"], `${i}.txt`)))}
    >
      pick
    </button>
  ),
}));

const user = userEvent.setup();
const upload = async (count: number) => {
  mockPicked = count;
  (uploadFilesToAssignment as jest.Mock).mockResolvedValue(count);
  render(<AddFileButton assignment={{ _id: "a1", title: "A1" } as Assignment} />);
  await user.click(screen.getByText("Add Files"));
  await user.click(screen.getByRole("button", { name: "pick" }));
  await user.click(screen.getByRole("button", { name: "Add to Assignment" }));
};

describe("assignment AddFileButton", () => {
  it("says 1 file for a single upload", async () => {
    await upload(1);
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("1 file added to assignment A1!"));
  });

  it("says files in lowercase for several", async () => {
    await upload(2);
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("2 files added to assignment A1!"));
  });

  it("refuses more than 5 files without a request", async () => {
    await upload(6);
    expect(toast.error).toHaveBeenCalledWith("You can upload up to 5 files at a time.");
    expect(uploadFilesToAssignment).not.toHaveBeenCalled();
  });
});
