import { screen, render, waitFor, act } from "@testing-library/react";
import Card from "../Card";
import { Course } from "@/schema/course.types";
import { User } from "@/schema/user.types";

const updatedAt = Date.now().toString();

const mockCourse: Course = {
  _id: "1",
  title: "Test Course",
  description: "This is a test course",
  image: "test.png",
  instructor: {
    username: "testUser",
    email: "",
    about: "about me section",
  },
  status: "Public",
  students: [],
  modules: [],
  assignments: [],
  announcements: [],
  updatedAt,
  price: "",
  prerequisites: [],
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
    expect(updatedAtElement).toHaveTextContent(`Updated: ${updatedAt}`);
  });

  it("should render a manage card for a course with students", () => {
    const studentArr: User[] = [
      {
        username: "testUser1",
        email: "",
        about: "about me section",
      },
      {
        username: "testUser2",
        email: "",
        about: "about me section",
      },
    ];
    const studentCourse = { ...mockCourse, students: studentArr };
    render(<Card course={studentCourse} type="manage" />);

    const students = screen.getByText(`${studentArr.length} students`);
    expect(students).toBeInTheDocument();
  });
});
