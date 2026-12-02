import { render, screen } from "@testing-library/react";
import api from "@/utils/axiosInstance";
import CourseModules from "../page";

const course = { _id: "c1" };
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("@/context/CourseContext", () => ({ useCourseContext: () => ({ course }) }));
jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { get: jest.fn() } }));
jest.mock("@/utils/handleAxiosError", () => jest.fn());

const withActivities = (activities: object[]) =>
  (api.get as jest.Mock).mockResolvedValue({ data: [{ _id: "m1", title: "Week 1", activities, files: [] }] });

describe("student Modules page", () => {
  it("skips an activity whose item was deleted and shows the rest", async () => {
    withActivities([{ type: "Assignment", content: null }, { type: "Quiz", content: { _id: "q1", title: "Quiz 1", dueDate: null } }]);
    render(<CourseModules />);
    expect(await screen.findByText("Week 1")).toBeInTheDocument();
    expect(screen.getByText("Quiz 1")).toBeInTheDocument();
    expect(screen.getByText("Activities")).toBeInTheDocument();
  });

  it("hides the Activities label when no live activity is left", async () => {
    withActivities([{ type: "Assignment", content: null }]);
    render(<CourseModules />);
    expect(await screen.findByText("Week 1")).toBeInTheDocument();
    expect(screen.queryByText("Activities")).not.toBeInTheDocument();
  });
});
