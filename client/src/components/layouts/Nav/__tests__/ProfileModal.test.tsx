import { render, screen, waitFor } from "@testing-library/react";
import ProfileModal from "../ProfileModal";
import api from "@/utils/axiosInstance";

jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { get: jest.fn(), patch: jest.fn() } }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { error: jest.fn(), success: jest.fn() } }));

const HINT = "Signed in with Google: your email comes from your Google account.";

const renderWith = async (user: object) => {
  (api.get as jest.Mock).mockResolvedValue({ data: { user: { username: "u", email: "u@x.com", about: "", ...user } } });
  render(<ProfileModal setIsProfileOpen={jest.fn()} handleLogout={jest.fn()} refreshUserProfile={jest.fn()} />);
  await waitFor(() => expect(screen.getByLabelText("Email")).toHaveAttribute("placeholder", "u@x.com"));
  return screen.getByLabelText("Email");
};

describe("ProfileModal email", () => {
  it("is fixed with a hint for a Google-linked account", async () => {
    expect(await renderWith({ hasPassword: false, hasGoogle: true })).toBeDisabled();
    expect(screen.getByText(HINT)).toBeInTheDocument();
  });

  it("is editable for a password account", async () => {
    expect(await renderWith({ hasPassword: true, hasGoogle: false })).toBeEnabled();
    expect(screen.queryByText(HINT)).not.toBeInTheDocument();
  });
});
