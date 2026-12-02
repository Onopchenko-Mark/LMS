import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Navigation from "../Navigation";
import { useAuth } from "@/context/AuthContext";
import api from "@/utils/axiosInstance";

let pathname = "/dashboard";
jest.mock("next/navigation", () => ({ usePathname: () => pathname }));
jest.mock("@/context/AuthContext", () => ({ PUBLIC_PATHS: ["/", "/login", "/signup", "/privacy"], useAuth: jest.fn() }));
jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { get: jest.fn(), patch: jest.fn() } }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { error: jest.fn(), success: jest.fn() } }));

const refreshUser = jest.fn().mockResolvedValue(undefined);
const auth = (user: object | null, loading = false) =>
  (useAuth as jest.Mock).mockReturnValue({ user, loading, logout: jest.fn(), refreshUser });

// The selector globals.css uses to give --nav-h the second row on small screens
const pagesRow = () => document.querySelector("#navigation [data-nav-pages]");

beforeEach(() => {
  pathname = "/dashboard";
});

describe("Navigation while the session is checked", () => {
  it("shows a placeholder, not the sign-in links, on a private page", () => {
    auth(null, true);
    render(<Navigation />);
    expect(screen.queryByRole("link", { name: "Log in" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Sign up" })).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Main" })).not.toBeInTheDocument();
    expect(screen.getByTestId("nav-pages-placeholder")).toBe(pagesRow());
    expect(screen.getByTestId("nav-avatar-placeholder")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "CourseNest" })).toBeInTheDocument();
  });

  it("keeps a single row on a public page", () => {
    pathname = "/";
    auth(null, true);
    render(<Navigation />);
    expect(screen.queryByRole("link", { name: "Log in" })).not.toBeInTheDocument();
    expect(screen.queryByTestId("nav-pages-placeholder")).not.toBeInTheDocument();
    expect(pagesRow()).toBeNull();
    expect(screen.getByTestId("nav-avatar-placeholder")).toBeInTheDocument();
  });
});

describe("Navigation signed out", () => {
  it("shows Log in and Sign up once the visitor is known to be signed out", () => {
    auth(null);
    render(<Navigation />);
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Sign up" })).toHaveAttribute("href", "/signup");
    expect(screen.getByRole("navigation", { name: "Account" })).toBeInTheDocument();
    expect(screen.queryByTestId("nav-avatar-placeholder")).not.toBeInTheDocument();
    expect(pagesRow()).toBeNull();
  });
});

describe("Navigation signed in", () => {
  it.each([false, true])("shows the pages and the profile (loading %s)", (loading) => {
    auth({ username: "sam", profilePicture: null }, loading);
    render(<Navigation />);
    const main = screen.getByRole("navigation", { name: "Main" });
    expect(main).toBe(pagesRow());
    expect(main.querySelectorAll("a")).toHaveLength(4);
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Profile and settings for sam" })).toHaveTextContent("S");
    expect(screen.queryByRole("link", { name: "Log in" })).not.toBeInTheDocument();
    expect(screen.queryByTestId("nav-avatar-placeholder")).not.toBeInTheDocument();
  });

  it("shows the context user's picture and sends no request of its own", () => {
    auth({ username: "sam", profilePicture: "data:image/png;base64,AAAA" });
    render(<Navigation />);
    expect(screen.getByRole("button", { name: "Profile and settings for sam" }).querySelector("img")).toBeInTheDocument();
    expect(api.get).not.toHaveBeenCalled();
  });

  it("follows a renamed context user", () => {
    auth({ username: "sam", profilePicture: null });
    const { rerender } = render(<Navigation />);
    auth({ username: "zoe", profilePicture: null });
    rerender(<Navigation />);
    expect(screen.getByRole("button", { name: "Profile and settings for zoe" })).toHaveTextContent("Z");
  });

  it("gives ProfileModal the context refresh", async () => {
    auth({ username: "sam", profilePicture: null });
    (api.get as jest.Mock).mockResolvedValue({ data: { user: { username: "sam", email: "s@x.dev", about: "", hasPassword: true } } });
    (api.patch as jest.Mock).mockResolvedValue({});
    render(<Navigation />);
    fireEvent.click(screen.getByRole("button", { name: "Profile and settings for sam" }));
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/session"));
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
    await waitFor(() => expect(refreshUser).toHaveBeenCalledTimes(1));
    expect(api.patch).toHaveBeenCalled();
  });
});
