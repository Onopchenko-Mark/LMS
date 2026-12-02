import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AnnouncementsPage from "../page";
import { useCourseContext } from "@/context/CourseContext";
import { formatDateTime } from "@/utils/dueDate";

jest.mock("@/context/CourseContext", () => ({ useCourseContext: jest.fn() }));

const content = "Line one\n\nLine two";
const createdAt = "2026-12-03T01:30:00.000Z";
const course = {
  _id: "c1",
  announcements: [{ _id: "a1", title: "Welcome", content, createdAt, postedBy: "Prof", course: "c1" }],
};

describe("AnnouncementsPage", () => {
  it("opens an announcement from the keyboard with its local date and line breaks", async () => {
    const user = userEvent.setup();
    (useCourseContext as jest.Mock).mockReturnValue({ course });
    const { container } = render(<AnnouncementsPage />);
    const toggle = screen.getByRole("button", { name: "Welcome" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(container.querySelector("svg.lucide-chevron-up")).not.toBeNull();
    expect(screen.queryByText("Prof", { exact: false })).toBeNull();

    await user.tab();
    expect(toggle).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(container.querySelector("svg.lucide-chevron-down")).not.toBeNull();
    const body = screen.getByText((_, el) => el?.textContent === content && el.tagName === "DIV");
    expect(body).toHaveClass("whitespace-pre-wrap", "break-words");
    expect(screen.getByText(formatDateTime(createdAt), { exact: false })).toBeInTheDocument();
    expect(screen.queryByText(/\d{4}-\d{2}-\d{2}/)).toBeNull();

    await user.keyboard(" ");
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Line one", { exact: false })).toBeNull();
  });
});
