import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import toast from "react-hot-toast";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { addModuleToCourse } from "@/app/manageCourses/services/moduleService";
import { addAssignmentToCourse } from "@/app/manageCourses/services/assignmentService";
import { addExerciseToModule } from "@/app/manageCourses/services/exerciseService";
import AddModuleButton from "@/app/manageCourses/[id]/modules/components/module/AddModuleButton";
import AddAssignmentButton from "@/app/manageCourses/[id]/assignments/components/CreateAssignmentButton";
import AddAnnounceButton from "@/app/manageCourses/[id]/announcements/components/AddAnnounceButton";
import EditAnnounceModal from "@/app/manageCourses/[id]/announcements/components/EditAnnounceModal";
import AddExerciseModal from "@/app/manageCourses/[id]/modules/components/material/modals/AddExerciseModal";

jest.mock("next/navigation", () => ({ useParams: () => ({ id: "c1" }) }));
const fetchCourse = jest.fn().mockResolvedValue(undefined);
const updateCourseModule = jest.fn();
jest.mock("@/context/CourseContext", () => ({
  useCourseContext: () => ({ course: { _id: "c1" }, currentModule: { _id: "m1" }, fetchCourse, updateCourseModule }),
}));
jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { post: jest.fn(), patch: jest.fn() } }));
jest.mock("@/utils/handleAxiosError", () => ({ __esModule: true, default: jest.fn() }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));
jest.mock("@/app/manageCourses/services/moduleService", () => ({ addModuleToCourse: jest.fn() }));
jest.mock("@/app/manageCourses/services/assignmentService", () => ({ addAssignmentToCourse: jest.fn() }));
jest.mock("@/app/manageCourses/services/exerciseService", () => ({ addExerciseToModule: jest.fn() }));

const field = (name: string) => document.querySelector(`[name="${name}"]`) as HTMLInputElement;
const type = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });
const dialogHeading = (name: string) =>
  screen.getAllByRole("heading", { name }).find((h) => h.closest("div.fixed"))!;
const refreshedAndClosed = (name: string) => () => {
  expect(fetchCourse).toHaveBeenCalledWith("c1");
  expect(screen.queryAllByRole("heading", { name }).filter((h) => h.closest("div.fixed"))).toHaveLength(0);
};
const closeExercise = jest.fn();

// Holds a request open so the test decides when it settles
const pending = (mock: jest.Mock) => {
  const handle = {} as { resolve: (v: unknown) => void; reject: (e: unknown) => void };
  mock.mockReturnValue(new Promise((resolve, reject) => Object.assign(handle, { resolve, reject })));
  return handle;
};

const dialogs = [
  {
    name: "New Module",
    label: "Add Module",
    service: addModuleToCourse as jest.Mock,
    open: () => render(<AddModuleButton />) && fireEvent.click(screen.getByText("New Module")),
    fill: () => type("name", "Week 1"),
    closed: refreshedAndClosed("New Module"),
  },
  {
    name: "New Assignment",
    label: "Add Assignment",
    service: addAssignmentToCourse as jest.Mock,
    open: () => render(<AddAssignmentButton />) && fireEvent.click(screen.getByText("New Assignment")),
    fill: () => type("title", "Essay"),
    closed: refreshedAndClosed("New Assignment"),
  },
  {
    name: "New Announcement",
    label: "Add Announcement",
    service: api.post as jest.Mock,
    open: () => render(<AddAnnounceButton />) && fireEvent.click(screen.getByText("New Announcement")),
    fill: () => {
      type("title", "Midterm moved");
      type("content", "Room 101");
    },
    closed: refreshedAndClosed("New Announcement"),
  },
  {
    name: "Add Exercise",
    label: "Add to Module",
    service: addExerciseToModule as jest.Mock,
    open: () => render(<AddExerciseModal closeModal={closeExercise} />),
    fill: async () => {
      type("title", "Loops");
      const inputs = document.querySelectorAll('input[type="file"]');
      for (const [i, input] of Array.from(inputs).entries())
        fireEvent.change(input, { target: { files: [new File(["x"], `code${i}.py`)] } });
      await screen.findByText("code1.py");
    },
    closed: () => {
      expect(updateCourseModule).toHaveBeenCalledWith("m1");
      expect(closeExercise).toHaveBeenCalledTimes(1);
    },
  },
];

describe.each(dialogs)("$name dialog", ({ name, label, service, open, fill, closed }) => {
  it("sits above the floating status buttons", () => {
    open();
    const overlay = dialogHeading(name).closest("div.fixed");
    expect(overlay).toHaveClass("z-[60]");
    expect(overlay).not.toHaveClass("z-50");
  });

  it("sends one request on a double submit and re-enables after a failure", async () => {
    const request = pending(service);
    open();
    await fill();
    const button = screen.getByRole("button", { name: label });
    fireEvent.click(button);
    fireEvent.click(button);
    const form = button.closest("form");
    if (form) fireEvent.submit(form);
    expect(service).toHaveBeenCalledTimes(1);
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent("Saving...");

    await act(async () => request.reject(new Error("boom")));
    expect(handleAxiosError).toHaveBeenCalledTimes(1);
    expect(button).toBeEnabled();
    expect(button).toHaveTextContent(label);
    expect(dialogHeading(name)).toBeInTheDocument();

    await act(async () => fireEvent.click(button));
    expect(service).toHaveBeenCalledTimes(2);
  });

  it("refreshes and closes on success", async () => {
    const request = pending(service);
    open();
    await fill();
    fireEvent.click(screen.getByRole("button", { name: label }));
    await act(async () => request.resolve({ data: {} }));
    expect(toast.success).toHaveBeenCalledTimes(1);
    closed();
  });
});

describe("New Announcement dialog", () => {
  const open = dialogs[2].open;

  it("marks Content as required and submits through the form", () => {
    open();
    const button = screen.getByRole("button", { name: "Add Announcement" });
    expect(field("content")).toBeRequired();
    expect(button).toHaveAttribute("type", "submit");
    expect(button.closest("form")).toBe(field("title").closest("form"));
  });

  it("does not post with an empty Content", () => {
    open();
    type("title", "Midterm moved");
    fireEvent.click(screen.getByRole("button", { name: "Add Announcement" }));
    expect(api.post).not.toHaveBeenCalled();
    expect(field("title")).toBeInTheDocument();
  });

  it("keeps the draft when the post fails", async () => {
    (api.post as jest.Mock).mockRejectedValue(new Error("boom"));
    open();
    dialogs[2].fill();
    fireEvent.click(screen.getByRole("button", { name: "Add Announcement" }));
    await waitFor(() => expect(handleAxiosError).toHaveBeenCalled());
    expect(field("title").value).toBe("Midterm moved");
    expect(field("content").value).toBe("Room 101");
    expect(fetchCourse).not.toHaveBeenCalled();
  });

  it("closes and refetches on success", async () => {
    (api.post as jest.Mock).mockResolvedValue({ data: {} });
    open();
    dialogs[2].fill();
    fireEvent.click(screen.getByRole("button", { name: "Add Announcement" }));
    await waitFor(() => expect(field("title")).toBeNull());
    expect(api.post).toHaveBeenCalledWith("/announcements/c1", { title: "Midterm moved", content: "Room 101" });
    expect(toast.success).toHaveBeenCalled();
    expect(fetchCourse).toHaveBeenCalledWith("c1");
  });
});

it("the Edit Announcement dialog sits above the floating status buttons", () => {
  render(
    <EditAnnounceModal
      cid="c1"
      announcement={{ _id: "a1", title: "T", content: "C" } as never}
      setEditModalOpen={jest.fn()}
      fetchCourse={fetchCourse}
    />
  );
  expect(dialogHeading("Edit Announcement").closest("div.fixed")).toHaveClass("z-[60]");
});
