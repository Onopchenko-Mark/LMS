import { render, screen } from "@testing-library/react";
import useLoadCourses from "@/hooks/useLoadCourses";
import ExplorePage from "../exploreCourses/page";
import CoursesPage from "../currentCourses/page";
import ManagePage from "../manageCourses/page";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn() }) }));
jest.mock("@/hooks/useProtectedPage", () => () => null);
jest.mock("@/hooks/useLoadCourses", () => jest.fn());
jest.mock("@/components/CourseCards/Card", () => function Card({ course }: { course: { title: string } }) {
  return <p>{course.title}</p>;
});

beforeEach(() => (useLoadCourses as jest.Mock).mockReturnValue({ courses: [], loadingCourses: false, failed: true, refetch: jest.fn() }));

// A list that failed to load must not read as an account with no courses.
describe("course lists that fail to load", () => {
  it.each([
    ["Explore", ExplorePage, "Could not load courses.", "No courses to join yet"],
    ["Your Courses", CoursesPage, "Could not load your courses.", "You are not enrolled in any courses yet"],
    ["Courses You Manage", ManagePage, "Could not load the courses you manage.", "You are not teaching any courses yet"],
  ])("%s shows the error, not the empty state", (_, Page, error, empty) => {
    render(<Page />);
    expect(screen.getByRole("alert")).toHaveTextContent(error);
    expect(screen.queryByText(empty)).toBeNull();
  });
});
