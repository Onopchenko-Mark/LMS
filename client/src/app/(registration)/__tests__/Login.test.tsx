import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import LoginPage from "../login/page";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import api from "@/utils/axiosInstance";
import "@testing-library/jest-dom";

// Mocking dependencies
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(),
}));

jest.mock("@/context/AuthContext", () => ({
  useAuth: jest.fn(),
}));

jest.mock("@/utils/axiosInstance", () => ({ get: jest.fn() }));
const providers = (google: boolean) =>
  (api.get as jest.Mock).mockResolvedValue({ data: { google } });

describe("LoginPage", () => {
  let mockLogin: jest.Mock;
  let mockReplace: jest.Mock;

  beforeEach(() => {
    mockLogin = jest.fn().mockResolvedValue(undefined);
    mockReplace = jest.fn();

    (useAuth as jest.Mock).mockReturnValue({
      user: null,
      loading: false,
      login: mockLogin,
    });

    (useRouter as jest.Mock).mockReturnValue({ replace: mockReplace });
    providers(false);
    window.history.replaceState(null, "", "/login");
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test("renders the login form correctly", () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: null,
      loading: false,
      login: mockLogin,
    });

    render(<LoginPage />);

    expect(
      screen.getByRole("heading", { name: /welcome back!/i })
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /log in/i })).toBeInTheDocument();
  });

  test("displays loading spinner when loading is true", () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: null,
      loading: true,
      login: mockLogin,
    });

    render(<LoginPage />);

    expect(screen.getByText(/loading.../i)).toBeInTheDocument();
  });

  test("calls login function when form is submitted", async () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: null,
      loading: false,
      login: mockLogin,
    });

    render(<LoginPage />);

    // Ensure inputs exist
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/password/i);
    const form = screen.getByTestId("login-form");

    fireEvent.change(emailInput, { target: { value: "test@example.com" } });
    fireEvent.change(passwordInput, { target: { value: "password123" } });

    expect(emailInput).toHaveValue("test@example.com");
    expect(passwordInput).toHaveValue("password123");

    fireEvent.submit(form);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledTimes(1);
      expect(mockLogin).toHaveBeenCalledWith("test@example.com", "password123");
    });
  });

  test("redirects when user is authenticated", async () => {
    (useAuth as jest.Mock).mockReturnValue({
      user: { email: "test@example.com" },
      loading: false,
      login: mockLogin,
    });

    render(<LoginPage />);

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/dashboard");
    });
  });

  test("leaves the redirect to a pending intent", async () => {
    sessionStorage.setItem("signInIntent", JSON.stringify({ join: "c1" }));
    (useAuth as jest.Mock).mockReturnValue({ user: { email: "test@example.com" }, loading: false, login: mockLogin });

    render(<LoginPage />);

    expect(await screen.findByText(/loading.../i)).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
    sessionStorage.clear();
  });

  test("shows Continue with Google only when the server offers it", async () => {
    providers(true);
    render(<LoginPage />);
    const link = await screen.findByRole("link", { name: /continue with google/i });
    expect(link).toHaveAttribute("href", expect.stringMatching(/\/api\/auth\/google$/));
    expect(api.get).toHaveBeenCalledWith("/auth/providers");
  });

  test("hides the Google button when the server does not offer it", async () => {
    render(<LoginPage />);
    await waitFor(() => expect(api.get).toHaveBeenCalled());
    expect(screen.queryByRole("link", { name: /google/i })).not.toBeInTheDocument();
  });

  test("hides the demo when NEXT_PUBLIC_DEMO is not true", () => {
    render(<LoginPage />);
    expect(screen.queryByText(/try the demo/i)).not.toBeInTheDocument();
  });

  test("signs in as a demo account when NEXT_PUBLIC_DEMO is true", async () => {
    process.env.NEXT_PUBLIC_DEMO = "true";
    try {
      render(<LoginPage />);
      const demo = screen.getByRole("region", { name: /try the demo/i });
      expect(demo).toHaveTextContent(/demo data resets every night/i);
      fireEvent.click(screen.getByRole("button", { name: "Student" }));
      fireEvent.click(screen.getByRole("button", { name: "Instructor" }));
      await waitFor(() => {
        expect(mockLogin).toHaveBeenCalledWith("student@demo.coursenest.dev", "coursenest-demo");
        expect(mockLogin).toHaveBeenCalledWith("instructor@demo.coursenest.dev", "coursenest-demo");
      });
    } finally {
      delete process.env.NEXT_PUBLIC_DEMO;
    }
  });

  test("explains a failed Google sign-in", () => {
    window.history.replaceState(null, "", "/login?error=google");
    render(<LoginPage />);
    expect(screen.getByRole("alert")).toHaveTextContent(/google sign-in did not work/i);
  });
});
