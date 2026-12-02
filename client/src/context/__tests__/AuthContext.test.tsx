import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import toast from "react-hot-toast";
import { AuthProvider, useAuth } from "../AuthContext";
import api, { setOnSignedOut } from "@/utils/axiosInstance";
import { hasIntent, saveIntent } from "@/utils/signInIntent";

const push = jest.fn();
const replace = jest.fn();
let pathname = "/";
const router = { push, replace };
jest.mock("next/navigation", () => ({ useRouter: () => router, usePathname: () => pathname }));
jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { get: jest.fn(), post: jest.fn() }, setOnSignedOut: jest.fn() }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { error: jest.fn(), success: jest.fn() } }));

const signedOut = Object.assign(new Error("Unauthorized"), { response: { status: 401, data: { message: "Not signed in" } } });

const Status = () => <p>{useAuth().loading ? "checking" : "done"}</p>;

// Moving to another page: the previous render goes, sessionStorage stays.
const renderAt = async (path: string, session?: object) => {
  cleanup();
  pathname = path;
  if (session) (api.get as jest.Mock).mockResolvedValue({ data: session });
  else (api.get as jest.Mock).mockRejectedValue(signedOut);
  render(<AuthProvider><Status /></AuthProvider>);
  await waitFor(() => expect(screen.getByText("done")).toBeInTheDocument());
};

describe("AuthProvider signed out", () => {
  it.each(["/", "/login", "/signup", "/privacy"])("stays on the public page %s without a toast", async (path) => {
    await renderAt(path);
    expect(push).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("sends a private page to the login page", async () => {
    await renderAt("/dashboard");
    expect(push).toHaveBeenCalledWith("/login");
  });

  it("sends an action that needs a session to the login page", async () => {
    await renderAt("/");
    act(() => (setOnSignedOut as jest.Mock).mock.calls[0][0]());
    expect(push).toHaveBeenCalledWith("/login");
  });

  it("gives up on a pending intent back on the landing page, not on the sign-in pages", async () => {
    saveIntent({ join: "c1" });
    await renderAt("/signup");
    expect(hasIntent()).toBe(true);
    await renderAt("/");
    expect(hasIntent()).toBe(false);
  });
});

describe("AuthProvider after signing in", () => {
  const session = { user: { username: "sam" } };
  afterEach(() => sessionStorage.clear());

  it("goes back to the private page that sent the visitor to log in", async () => {
    await renderAt("/currentCourses/c1");
    expect(push).toHaveBeenCalledWith("/login");
    await renderAt("/login", session);
    expect(replace).toHaveBeenCalledWith("/currentCourses/c1");
    expect(hasIntent()).toBe(false);
  });

  it("joins the course the visitor tried to enrol in", async () => {
    saveIntent({ join: "c1" });
    (api.post as jest.Mock).mockResolvedValue({});
    await renderAt("/dashboard", session);
    expect(api.post).toHaveBeenCalledWith("courses/c1/join");
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/currentCourses"));
  });

  it("goes nowhere without a pending intent", async () => {
    await renderAt("/dashboard", session);
    expect(replace).not.toHaveBeenCalled();
  });
});

describe("AuthProvider logout", () => {
  const LogOut = () => {
    const { logout } = useAuth();
    return <button onClick={logout}>out</button>;
  };

  it("posts JSON to /signout and goes to the login page", async () => {
    cleanup();
    pathname = "/dashboard";
    (api.get as jest.Mock).mockResolvedValue({ data: { user: { username: "sam" } } });
    (api.post as jest.Mock).mockResolvedValue({});
    render(<AuthProvider><LogOut /></AuthProvider>);
    await act(async () => screen.getByText("out").click());
    expect(api.post).toHaveBeenCalledWith("/signout", {});
    expect(api.get).not.toHaveBeenCalledWith("/signout");
    expect(toast.success).toHaveBeenCalledWith("Logout success!");
    expect(push).toHaveBeenCalledWith("/login");
  });
});
