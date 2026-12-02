import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import toast from "react-hot-toast";
import api from "@/utils/axiosInstance";
import EditAnnounceModal from "../components/EditAnnounceModal";

jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { patch: jest.fn() } }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { error: jest.fn(), success: jest.fn() } }));

const announcement = { _id: "a1", title: "Old", content: "Body", createdAt: "", postedBy: "u1", course: "c1" };

const renderModal = () => {
  const setOpen = jest.fn();
  const fetchCourse = jest.fn();
  render(<EditAnnounceModal cid="c1" announcement={announcement} setEditModalOpen={setOpen} fetchCourse={fetchCourse} />);
  fireEvent.click(screen.getByRole("button", { name: "Edit Announcement" }));
  return { setOpen, fetchCourse };
};

describe("EditAnnounceModal", () => {
  it("shows 'Announcement updated' after saving", async () => {
    (api.patch as jest.Mock).mockResolvedValue({});
    const { setOpen, fetchCourse } = renderModal();
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Announcement updated"));
    expect(api.patch).toHaveBeenCalledWith("announcements/a1", { title: "Old", content: "Body" });
    expect(setOpen).toHaveBeenCalledWith(false);
    expect(fetchCourse).toHaveBeenCalledWith("c1");
  });

  it("shows no success toast when saving fails", async () => {
    (api.patch as jest.Mock).mockRejectedValue(new Error("x"));
    renderModal();
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(toast.success).not.toHaveBeenCalled();
  });
});
