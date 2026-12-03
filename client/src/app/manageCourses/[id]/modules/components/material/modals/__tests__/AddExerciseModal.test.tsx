import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import toast from "react-hot-toast";
import handleAxiosError from "@/utils/handleAxiosError";
import { addExerciseToModule } from "@/app/manageCourses/services/exerciseService";
import AddExerciseModal from "../AddExerciseModal";

const mockUpdateCourseModule = jest.fn();
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { error: jest.fn(), success: jest.fn() } }));
jest.mock("@/utils/handleAxiosError", () => jest.fn());
jest.mock("@/app/manageCourses/services/exerciseService", () => ({ addExerciseToModule: jest.fn() }));
jest.mock("@/context/CourseContext", () => ({
  useCourseContext: () => ({
    course: { _id: "c1" },
    currentModule: { _id: "m1", title: "Week 1" },
    updateCourseModule: mockUpdateCourseModule,
  }),
}));
jest.mock("@/components/Inputs/FileUpload", () => ({
  __esModule: true,
  default: ({ setFiles }: { setFiles: (f: File[]) => void }) => (
    <button type="button" onClick={() => setFiles([new File(["x"], "f.py")])}>
      pick
    </button>
  ),
}));

const closeModal = jest.fn();
const user = userEvent.setup();
const submitWith = async (picks: number[]) => {
  render(<AddExerciseModal closeModal={closeModal} />);
  const buttons = screen.getAllByRole("button", { name: "pick" });
  for (const i of picks) await user.click(buttons[i]);
  await user.click(screen.getByRole("button", { name: "Add to Module" }));
};

describe("AddExerciseModal", () => {
  for (const [picks, message] of [
    [[0], "Please upload the testing code file."],
    [[1], "Please upload the starter code file."],
    [[], "Please upload the starter code and testing code files."],
  ] as [number[], string][])
    it(`asks for the missing file: ${message}`, async () => {
      await submitWith(picks);
      expect(toast.error).toHaveBeenCalledTimes(1);
      expect(toast.error).toHaveBeenCalledWith(message);
      expect(addExerciseToModule).not.toHaveBeenCalled();
      expect(handleAxiosError).not.toHaveBeenCalled();
      expect(closeModal).not.toHaveBeenCalled();
    });

  it("marks both file fields required", () => {
    render(<AddExerciseModal closeModal={closeModal} />);
    expect(screen.getByText("Starter Code").textContent).toContain("*");
    expect(screen.getByText("Testing Code").textContent).toContain("*");
  });

  it("creates the exercise when both files are present", async () => {
    (addExerciseToModule as jest.Mock).mockResolvedValue({});
    await submitWith([0, 1]);
    await waitFor(() => expect(closeModal).toHaveBeenCalledTimes(1));
    expect(addExerciseToModule).toHaveBeenCalledWith(
      "c1",
      "m1",
      expect.objectContaining({ starterCode: expect.any(File), testingCode: expect.any(File) })
    );
    expect(mockUpdateCourseModule).toHaveBeenCalledWith("m1");
    expect(toast.success).toHaveBeenCalledWith("Exercise added successfully!");
  });

  it("reports server errors through handleAxiosError", async () => {
    (addExerciseToModule as jest.Mock).mockRejectedValue(new Error("boom"));
    await submitWith([0, 1]);
    await waitFor(() => expect(handleAxiosError).toHaveBeenCalled());
    expect(closeModal).not.toHaveBeenCalled();
  });
});
