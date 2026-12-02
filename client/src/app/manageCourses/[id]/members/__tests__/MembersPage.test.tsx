import { render, screen } from "@testing-library/react";
import MembersPage from "../page";

jest.mock("@/context/CourseContext", () => ({
  useCourseContext: () => ({ course: { _id: "c1", title: "Intro", students: [], tas: [] }, setCourse: jest.fn() }),
}));
jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { post: jest.fn(), delete: jest.fn() } }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));

describe("MembersPage", () => {
  it("each member section is the positioned box for its inner shadow", () => {
    render(<MembersPage />);
    for (const name of ["Students", "TAs"]) {
      const heading = screen.getByRole("heading", { level: 3, name });
      expect(heading.parentElement).toHaveClass("inner-shadow-md");
      expect(heading.closest("section")).toHaveClass("relative");
    }
  });
});
