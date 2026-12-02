import { fireEvent, render, screen } from "@testing-library/react";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { useCourseContext } from "@/context/CourseContext";
import GradebookPage from "../grades/page";
import CourseAssignments from "../assignments/page";
import AnnouncementsPage from "../announcements/page";

jest.mock("@/context/CourseContext", () => ({ useCourseContext: jest.fn() }));
jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { get: jest.fn() } }));
jest.mock("@/utils/handleAxiosError", () => ({ __esModule: true, default: jest.fn() }));
jest.mock("../grades/WeightChart", () => function WeightChart() {
  return <p>Weight chart</p>;
});
jest.mock("../assignments/components/CourseAssignment", () => function CourseAssignment({ assignment }: { assignment: { title: string } }) {
  return <p>{assignment.title}</p>;
});
jest.mock("../assignments/components/CreateAssignmentButton", () => function AddAssignmentButton() {
  return <p>New Assignment</p>;
});
jest.mock("../announcements/components/AddAnnounceButton", () => function AddAnnounceButton() {
  return <p>New Announcement</p>;
});
jest.mock("../announcements/components/Announce", () => function Announce({ announcement }: { announcement: { title: string } }) {
  return <p>{announcement.title}</p>;
});
jest.mock("../announcements/components/EditAnnounceModal", () => function EditAnnounceModal() {
  return null;
});

const get = api.get as jest.Mock;
const course = { _id: "c1", announcements: [] };
const inCourse = (value: object | null, role = "ta") =>
  (useCourseContext as jest.Mock).mockReturnValue({ course: value, role, fetchCourse: jest.fn() });

beforeEach(() => inCourse(course));

describe("manage gradebook", () => {
  it("shows an error instead of an empty gradebook, and loads it on retry", async () => {
    get.mockRejectedValueOnce(new Error("Network Error")).mockResolvedValueOnce({ data: { items: [], students: [] } });
    render(<GradebookPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load the gradebook.");
    expect(screen.queryByText("Nothing to grade yet")).toBeNull();
    expect(screen.queryByText("Download CSV")).toBeNull();
    expect(handleAxiosError).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Nothing to grade yet")).toBeInTheDocument();
    expect(get).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("manage assignments", () => {
  it("shows an error, not 'No assignments yet', when the list fails to load", async () => {
    get.mockRejectedValue(new Error("Network Error"));
    render(<CourseAssignments />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load the assignments.");
    expect(screen.queryByText("No assignments yet")).toBeNull();
  });

  it("keeps the list on screen while the course refreshes", async () => {
    get.mockResolvedValueOnce({ data: [{ _id: "a1", title: "HW1" }] }).mockReturnValueOnce(new Promise(() => {}));
    const { rerender } = render(<CourseAssignments />);
    expect(await screen.findByText("HW1")).toBeInTheDocument();
    inCourse({ ...course });
    rerender(<CourseAssignments />);
    expect(screen.getByText("HW1")).toBeInTheDocument();
    expect(screen.queryByText(/Loading assignments/)).toBeNull();
  });
});

describe("manage announcements", () => {
  it("shows a spinner, not an empty list, before the course loads", () => {
    inCourse(null);
    render(<AnnouncementsPage />);
    expect(screen.getByText("Loading announcements...")).toBeInTheDocument();
    expect(screen.queryByText("New Announcement")).toBeNull();
    expect(screen.queryByText("No announcements yet")).toBeNull();
  });

  it("shows the empty state below the add tile", () => {
    render(<AnnouncementsPage />);
    expect(screen.getByText("New Announcement")).toBeInTheDocument();
    expect(screen.getByText("No announcements yet")).toBeInTheDocument();
  });
});
