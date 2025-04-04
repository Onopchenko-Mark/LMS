import { screen, render, waitFor } from "@testing-library/react";
import Card from "../Card";
import { Course } from "@/schema/course.types";
import { useRouter } from "next/navigation";

// Mock next/navigation
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(),
}));

const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  prefetch: jest.fn(),
  back: jest.fn(),
  forward: jest.fn(),
};

(useRouter as jest.Mock).mockReturnValue(mockRouter);

const mockCourse: Course = {
  _id: "1",
  title: "Test Course",
  description: "This is a test course",
  image: "test.png",
  instructor: {
    _id: "2",
    username: "testUser",
    email: "email@example.com",
    about: "about me section",
  },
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

describe("ExploreCard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render an explore card for a free course", async () => {
    render(<Card course={mockCourse} type="explore" />);

    const card = screen.getByTestId("explore-card");
    const title = screen.getByRole("heading", { name: "Test Course" });
    const description = screen.getByText("This is a test course");
    const price = screen.getByRole("heading", { name: "Free" });

    await waitFor(() => {
      expect(card).toBeInTheDocument();
      expect(title).toBeInTheDocument();
      expect(description).toBeInTheDocument();
      expect(price).toBeInTheDocument();
    });
  });

  it("should render an explore card for a paid course", async () => {
    const paidCourse = { ...mockCourse, price: "9.99" };
    render(<Card course={paidCourse} type="explore" />);
    const price = screen.getByText("$9.99");
    await waitFor(() => {
      expect(price).toBeInTheDocument();
    });
  });

  it("should render an explore card for a course with specified difficulty", async () => {
    const difficulty: "Beginner" | "Intermediate" | "Advanced" | undefined =
      "Beginner";
    const difficultyCourse = { ...mockCourse, difficulty };
    render(<Card course={difficultyCourse} type="explore" />);

    const diff = screen.getByText(difficulty);

    await waitFor(() => {
      expect(diff).toBeInTheDocument();
    });
  });
});
