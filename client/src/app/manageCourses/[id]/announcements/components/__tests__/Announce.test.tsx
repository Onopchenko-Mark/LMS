import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import toast from "react-hot-toast";
import Announce from "../Announce";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { Announcement } from "@/schema/announcement.types";
import { formatDateTime } from "@/utils/dueDate";

const fetchCourse = jest.fn().mockResolvedValue(undefined);
jest.mock("next/navigation", () => ({ useParams: () => ({ id: "c1" }) }));
jest.mock("@/context/CourseContext", () => ({ useCourseContext: () => ({ fetchCourse }) }));
jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { delete: jest.fn() } }));
jest.mock("@/utils/handleAxiosError", () => ({ __esModule: true, default: jest.fn() }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));

const setEditModalOpen = jest.fn();
const announcement = {
  _id: "a1", title: "Exam moved", content: "Body", createdAt: "2026-01-01T10:00:00.000Z", postedBy: "prof",
} as Announcement;

// Renders the card expanded and opens the delete confirmation.
const askToDelete = () => {
  const { container } = render(<Announce announcement={announcement} setEditModalOpen={setEditModalOpen} />);
  fireEvent.click(container.querySelector("svg")!);
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  return screen.getByRole("heading", { name: "Delete announcement?" }).parentElement!;
};
const confirm = () =>
  within(screen.getByRole("heading", { name: "Delete announcement?" }).parentElement!).getByRole("button", { name: "Delete" });

describe("Announce delete", () => {
  it("asks first, and cancel sends nothing", () => {
    expect(askToDelete()).toHaveTextContent(/Exam moved.*cannot be undone/);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText("Delete announcement?")).not.toBeInTheDocument();
    expect(api.delete).not.toHaveBeenCalled();
  });

  it("deletes once when confirmed and refreshes", async () => {
    (api.delete as jest.Mock).mockResolvedValue({});
    askToDelete();
    await userEvent.dblClick(confirm());
    await waitFor(() => expect(screen.queryByText("Delete announcement?")).not.toBeInTheDocument());
    expect(api.delete).toHaveBeenCalledTimes(1);
    expect(api.delete).toHaveBeenCalledWith("announcements/a1");
    expect(fetchCourse).toHaveBeenCalledWith("c1");
    expect(toast.success).toHaveBeenCalled();
  });

  it("reports a failure and closes", async () => {
    (api.delete as jest.Mock).mockRejectedValue(new Error("Not found"));
    askToDelete();
    fireEvent.click(confirm());
    await waitFor(() => expect(handleAxiosError).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByText("Delete announcement?")).not.toBeInTheDocument());
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("still opens the editor from Edit", () => {
    const { container } = render(<Announce announcement={announcement} setEditModalOpen={setEditModalOpen} />);
    fireEvent.click(container.querySelector("svg")!);
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(setEditModalOpen).toHaveBeenCalledWith(true);
    expect(screen.queryByText("Delete announcement?")).not.toBeInTheDocument();
  });
});

describe("Announce", () => {
  it("shows the body with its line breaks and the local posting date", () => {
    const content = "First paragraph.\n\nSecond paragraph.";
    const createdAt = "2026-12-03T01:30:00.000Z";
    const { container } = render(
      <Announce
        announcement={{ _id: "a1", title: "Test", content, createdAt, postedBy: "Ann", course: "c1" }}
        setEditModalOpen={jest.fn()}
      />
    );
    fireEvent.click(container.querySelector("svg")!);
    const body = screen.getByText((_, el) => el?.textContent === content && el.tagName === "DIV");
    expect(body).toHaveClass("whitespace-pre-wrap", "break-words");
    expect(screen.getByText(formatDateTime(createdAt), { exact: false })).toBeInTheDocument();
    expect(screen.queryByText(/\d{4}-\d{2}-\d{2}/)).toBeNull();
  });
});
