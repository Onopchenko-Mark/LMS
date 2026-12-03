import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import toast from "react-hot-toast";
import { addModuleToCourse } from "@/app/manageCourses/services/moduleService";
import AddModuleButton from "../AddModuleButton";

let mockPicked = 0;
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { error: jest.fn(), success: jest.fn() } }));
jest.mock("@/app/manageCourses/services/moduleService", () => ({ addModuleToCourse: jest.fn() }));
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
const submitWith = async (count: number) => {
  mockPicked = count;
  render(<AddModuleButton />);
  await user.click(screen.getByText("New Module"));
  await user.type(screen.getByPlaceholderText("Module Name"), "M6");
  await user.click(screen.getByRole("button", { name: "pick" }));
  await user.click(screen.getByRole("button", { name: "Add Module" }));
};

describe("AddModuleButton file cap", () => {
  it("refuses more than 5 files without a request", async () => {
    await submitWith(6);
    expect(toast.error).toHaveBeenCalledWith("You can upload up to 5 files at a time.");
    expect(addModuleToCourse).not.toHaveBeenCalled();
    expect(screen.getByPlaceholderText("Module Name")).toHaveValue("M6");
  });

  it("sends 5 files", async () => {
    (addModuleToCourse as jest.Mock).mockResolvedValue("M6");
    await submitWith(5);
    await waitFor(() => expect(addModuleToCourse).toHaveBeenCalledTimes(1));
    expect((addModuleToCourse as jest.Mock).mock.calls[0][3]).toHaveLength(5);
  });
});
