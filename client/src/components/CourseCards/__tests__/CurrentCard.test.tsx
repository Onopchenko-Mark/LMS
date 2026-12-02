import { screen, render } from "@testing-library/react";
import Card from "../Card";
import { Course } from "@/schema/course.types";

const mockCourse: Course = {
  _id: "1",
  title: "Test Course",
  description: "This is a test course",
  image: "test.png",
  instructor: { _id: "2", username: "testUser", email: "email@example.com", about: "about me section" },
  visibility: "Public",
  students: [],
  modules: [],
  assignments: [],
  announcements: [],
  updatedAt: "",
  price: "",
  prerequisites: [],
  status: "Published",
};

describe("CurrentCard", () => {
  it("renders the title, description and Go to Class link", () => {
    render(<Card course={mockCourse} type="current" />);
    expect(screen.getByRole("heading", { name: "Test Course" })).toBeInTheDocument();
    expect(screen.getByText("This is a test course")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Go to Class/ })).toHaveAttribute("href", "/currentCourses/1/modules");
  });

  it("does not render an unlabelled lessons icon", () => {
    const { container } = render(<Card course={mockCourse} type="current" />);
    expect(container.querySelector('[class*="lucide-layers"]')).toBeNull();
    expect(container.querySelectorAll("svg")).toHaveLength(1);
  });

  it("crops long descriptions", () => {
    render(<Card course={{ ...mockCourse, description: "a".repeat(80) }} type="current" />);
    expect(screen.getByText("a".repeat(67) + "...")).toBeInTheDocument();
  });
});
