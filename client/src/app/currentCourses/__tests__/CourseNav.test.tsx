import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import api from "@/utils/axiosInstance";
import { useCourseContext } from "@/context/CourseContext";
import CourseNav from "@/app/currentCourses/[id]/CourseNav";

const push = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/" }));
jest.mock("@/context/CourseContext", () => ({ useCourseContext: jest.fn() }));
jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { post: jest.fn() } }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));

const as = (role: string) =>
  (useCourseContext as jest.Mock).mockReturnValue({ course: { _id: "c1", title: "Algorithms" }, role });

describe("CourseNav", () => {
  it("opens the Leave course dialog outside the sticky course nav and leaves", async () => {
    as("student");
    (api.post as jest.Mock).mockResolvedValue({});
    render(<CourseNav selected="modules" />);
    const nav = screen.getByRole("navigation", { name: "Course" });
    fireEvent.click(screen.getByRole("button", { name: /leave course/i }));
    expect(nav).not.toContainElement(screen.getByText("Leave course?"));

    const confirm = screen.getAllByRole("button", { name: "Leave course" }).find((b) => !nav.contains(b))!;
    fireEvent.click(confirm);
    await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard"));
    expect(api.post).toHaveBeenCalledWith("/courses/c1/leave");
  });

  it("shows no Leave course to course staff", () => {
    as("instructor");
    render(<CourseNav selected="modules" />);
    expect(screen.queryByRole("button", { name: /leave course/i })).toBeNull();
  });
});
