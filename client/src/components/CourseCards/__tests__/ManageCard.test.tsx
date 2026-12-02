import { screen, render, fireEvent, waitFor } from "@testing-library/react";
import toast from "react-hot-toast";
import api from "@/utils/axiosInstance";
import Card from "../Card";
import { Course } from "@/schema/course.types";
import { User } from "@/schema/user.types";
import { formatDateTime } from "@/utils/dueDate";

jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { delete: jest.fn() } }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));

const updatedAt = new Date().toISOString();
const longTitle = "IntroductionToDistributedSystemsAndCloudComputing2026";

const mockCourse: Course = {
  _id: "1",
  title: "Test Course",
  description: "This is a test course",
  image: "test.png",
  instructor: {
    _id: "u0",
    username: "testUser",
    email: "",
    about: "about me section",
  },
  visibility: "Public",
  students: [],
  modules: [],
  assignments: [],
  announcements: [],
  updatedAt,
  price: "",
  prerequisites: [],
  status: "Published",
};

describe("ManageCard", () => {
  it("should render a manage card for a course with no students", () => {
    render(<Card course={mockCourse} type="manage" />);

    const title = screen.getByRole("heading", { name: "Test Course" });
    const price = screen.getByText("Free");
    const students = screen.getByText("No students");
    const updatedAtElement = screen.getByTestId("updated-at");

    expect(title).toBeInTheDocument();
    expect(price).toBeInTheDocument();
    expect(students).toBeInTheDocument();
    expect(updatedAtElement).toHaveTextContent(`Updated: ${formatDateTime(updatedAt)}`);
  });

  it("should render a manage card for a course with students", () => {
    const studentArr: User[] = [
      {
        _id: "u1",
        username: "testUser1",
        email: "",
        about: "about me section",
      },
      {
        _id: "u2",
        username: "testUser2",
        email: "",
        about: "about me section",
      },
    ];
    const studentCourse = { ...mockCourse, students: studentArr };
    render(<Card course={studentCourse} type="manage" />);

    const students = screen.getByText("2 students");
    expect(students).toBeInTheDocument();
  });

  it("marks a course the caller assists in with a TA badge and no delete button", () => {
    const { rerender } = render(<Card course={{ ...mockCourse, role: "instructor" }} type="manage" />);
    expect(screen.queryByText("TA")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(1);

    rerender(<Card course={{ ...mockCourse, role: "ta" }} type="manage" />);
    expect(screen.getByText("TA")).toBeInTheDocument();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("uses the singular for a course with one student and hides the count on a draft", () => {
    const oneUser: User = { _id: "u1", username: "testUser1", email: "", about: "about me section" };
    const { rerender } = render(<Card course={{ ...mockCourse, students: [oneUser] }} type="manage" />);
    expect(screen.getByText("1 student")).toBeInTheDocument();
    expect(screen.queryByText("1 students")).not.toBeInTheDocument();

    rerender(<Card course={{ ...mockCourse, status: "Draft", students: [oneUser] }} type="manage" />);
    expect(screen.queryByText(/student/)).not.toBeInTheDocument();
  });

  it("wraps a long unbroken title and keeps the TA pill at its size", () => {
    render(<Card course={{ ...mockCourse, role: "ta", title: longTitle }} type="manage" />);
    const title = screen.getByRole("heading", { name: longTitle });
    expect(title).toHaveClass("[overflow-wrap:anywhere]", "min-w-0");
    expect(title.parentElement).toHaveClass("min-w-0");
    expect(screen.getByText("TA")).toHaveClass("shrink-0");
  });

  describe("deleting a course", () => {
    const openDialog = (onDelete = jest.fn()) => {
      render(<Card course={{ ...mockCourse, role: "instructor" }} type="manage" onDelete={onDelete} />);
      fireEvent.click(screen.getByRole("button", { name: "Delete course Test Course" }));
      return onDelete;
    };

    it("labels the trigger as deleting the course, not closing", () => {
      render(<Card course={{ ...mockCourse, role: "instructor" }} type="manage" />);
      expect(screen.getByRole("button", { name: "Delete course Test Course" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "close" })).not.toBeInTheDocument();
    });

    it("names the course in the confirmation and warns it cannot be undone", () => {
      openDialog();
      expect(screen.getByRole("heading", { name: "Delete course?" })).toBeInTheDocument();
      expect(screen.getAllByText("Test Course")).toHaveLength(2);
      expect(screen.getByText(/cannot be undone/i)).toBeInTheDocument();
    });

    it("Cancel and the close button close the dialog without deleting", () => {
      openDialog();
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
      expect(screen.queryByRole("heading", { name: "Delete course?" })).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Delete course Test Course" }));
      fireEvent.click(screen.getByRole("button", { name: "close" }));
      expect(screen.queryByRole("heading", { name: "Delete course?" })).not.toBeInTheDocument();
      expect(api.delete).not.toHaveBeenCalled();
    });

    it("deletes, toasts and notifies the parent", async () => {
      (api.delete as jest.Mock).mockResolvedValue({});
      const onDelete = openDialog();
      fireEvent.click(screen.getByRole("button", { name: "Delete course" }));
      await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Course deleted"));
      expect(api.delete).toHaveBeenCalledTimes(1);
      expect(api.delete).toHaveBeenCalledWith("/courses/1");
      expect(onDelete).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole("heading", { name: "Delete course?" })).not.toBeInTheDocument();
    });

    it("keeps the dialog open when the delete fails", async () => {
      (api.delete as jest.Mock).mockRejectedValue(new Error("x"));
      const onDelete = openDialog();
      fireEvent.click(screen.getByRole("button", { name: "Delete course" }));
      await waitFor(() => expect(toast.error).toHaveBeenCalled());
      expect(onDelete).not.toHaveBeenCalled();
      expect(toast.success).not.toHaveBeenCalled();
      expect(screen.getByRole("heading", { name: "Delete course?" })).toBeInTheDocument();
    });
  });
});
