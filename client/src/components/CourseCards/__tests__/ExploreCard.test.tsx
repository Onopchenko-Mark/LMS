import { screen, render, waitFor, fireEvent } from "@testing-library/react";
import { AxiosError } from "axios";
import toast from "react-hot-toast";
import api from "@/utils/axiosInstance";
import { saveIntent } from "@/utils/signInIntent";
import Card from "../Card";
import { Course } from "@/schema/course.types";
import { useRouter } from "next/navigation";

jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { post: jest.fn() } }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { error: jest.fn(), success: jest.fn() } }));
jest.mock("@/utils/signInIntent", () => ({ saveIntent: jest.fn() }));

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

  describe("Enrol Now", () => {
    const enrolLink = () => screen.getByRole("link", { name: /Enrol Now|Joining/ });

    it("sends one join request however often it is clicked while pending", () => {
      (api.post as jest.Mock).mockReturnValue(new Promise(() => {}));
      render(<Card course={mockCourse} type="explore" />);
      for (let i = 0; i < 3; i++) fireEvent.click(enrolLink());
      expect(api.post).toHaveBeenCalledTimes(1);
      expect(api.post).toHaveBeenCalledWith("courses/1/join");
      expect(enrolLink()).toHaveTextContent("Joining...");
      expect(enrolLink()).toHaveAttribute("aria-disabled", "true");
    });

    it("on success toasts and replaces the route, staying in the joining state", async () => {
      (api.post as jest.Mock).mockResolvedValue({ data: { message: "Successfully enrolled in the course!" } });
      render(<Card course={mockCourse} type="explore" />);
      fireEvent.click(enrolLink());
      await waitFor(() => expect(mockRouter.replace).toHaveBeenCalledWith("/currentCourses"));
      expect(toast.success).toHaveBeenCalledWith("You joined Test Course");
      expect(toast.error).not.toHaveBeenCalled();
      expect(enrolLink()).toHaveTextContent("Joining...");
    });

    it("on failure shows the error and re-enables the button", async () => {
      const message = "This course is not open for enrollment.";
      (api.post as jest.Mock).mockRejectedValue(
        Object.assign(new AxiosError("Request failed"), { response: { status: 400, data: { message } } })
      );
      render(<Card course={mockCourse} type="explore" />);
      fireEvent.click(enrolLink());
      await waitFor(() => expect(toast.error).toHaveBeenCalledWith(message));
      expect(enrolLink()).toHaveTextContent("Enrol Now");
      expect(enrolLink()).not.toHaveAttribute("aria-disabled");
      fireEvent.click(enrolLink());
      expect(api.post).toHaveBeenCalledTimes(2);
    });

    it("signed out keeps the sign-in intent and shows no toast", async () => {
      (api.post as jest.Mock).mockRejectedValue(Object.assign(new Error("Unauthorized"), { signedOut: true }));
      render(<Card course={mockCourse} type="explore" />);
      fireEvent.click(enrolLink());
      await waitFor(() => expect(saveIntent).toHaveBeenCalledWith({ join: "1" }));
      expect(toast.error).not.toHaveBeenCalled();
      expect(mockRouter.replace).not.toHaveBeenCalled();
    });
  });
});
