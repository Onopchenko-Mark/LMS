import { screen, render } from "@testing-library/react";
import Card from "../Card";
import { Course } from "@/schema/course.types";
import { User } from "@/schema/user.types";
import { formatDateTime } from "@/utils/dueDate";

const updatedAt = new Date().toISOString();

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
});
