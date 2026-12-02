import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ProfileModal from "../ProfileModal";
import api from "@/utils/axiosInstance";

jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { get: jest.fn(), patch: jest.fn() } }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { error: jest.fn(), success: jest.fn() } }));
jest.mock("next/image", () => ({
  __esModule: true,
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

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

const DATA_URL = "data:image/png;base64,AAAA";

beforeEach(() => {
  URL.createObjectURL = jest.fn(() => "blob:preview");
  URL.revokeObjectURL = jest.fn();
});

// Opens the modal for a user with the given saved picture, then picks a file and cancels the picker.
const chooseThenCancel = async (profilePicture: string | null) => {
  (api.get as jest.Mock).mockResolvedValue({
    data: { user: { username: "u", email: "u@x.dev", about: "", profilePicture, hasPassword: true } },
  });
  render(<ProfileModal setIsProfileOpen={jest.fn()} handleLogout={jest.fn()} refreshUserProfile={jest.fn()} />);
  await waitFor(() => expect(screen.getByPlaceholderText("u")).toBeInTheDocument());
  const input = document.getElementById("profilePictureInput")!;
  fireEvent.change(input, { target: { files: [new File(["x"], "a.png", { type: "image/png" })] } });
  expect(screen.getByAltText("Profile Preview")).toHaveAttribute("src", "blob:preview");
  fireEvent.change(input, { target: { files: [] } });
};

describe("ProfileModal picture preview", () => {
  it("cancelling after a choice restores the saved picture", async () => {
    await chooseThenCancel(DATA_URL);
    expect(screen.getByAltText("Profile Preview")).toHaveAttribute("src", DATA_URL);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview");
  });

  it("no saved picture falls back to the placeholder", async () => {
    await chooseThenCancel(null);
    expect(screen.queryByAltText("Profile Preview")).not.toBeInTheDocument();
  });

  it("save after cancel sends no picture", async () => {
    (api.patch as jest.Mock).mockResolvedValue({});
    await chooseThenCancel(DATA_URL);
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
    await waitFor(() => expect(api.patch).toHaveBeenCalled());
    expect(((api.patch as jest.Mock).mock.calls[0][1] as FormData).get("profilePicture")).toBeNull();
  });
});
