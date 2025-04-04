import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import LoginPage from "../login/page";
import { useAuth } from "../../../context/AuthContext";
import { useRouter } from "next/navigation";
import "@testing-library/jest-dom";

// Mocking dependencies
jest.mock("next/navigation", () => ({
  useRouter: jest.fn(),
}));

jest.mock("../../../AuthContext", () => ({
  useAuth: jest.fn(),
}));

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
    expect(
      screen.getByRole("button", { name: /continue with google/i })
    ).toBeInTheDocument();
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
    const emailInput = await screen.findByLabelText(/email/i);
    const passwordInput = await screen.findByLabelText(/password/i);
    const form = screen.getByTestId("login-form");

    console.log("Email Input:", emailInput);
    console.log("Password Input:", passwordInput);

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
      expect(mockReplace).toHaveBeenCalledWith("/currentCourses");
    });
  });
});
