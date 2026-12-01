import { render, screen, waitFor } from "@testing-library/react";
import toast from "react-hot-toast";
import { AuthProvider, useAuth } from "../AuthContext";
import api from "@/utils/axiosInstance";

const push = jest.fn();
let pathname = "/";
jest.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => pathname }));
jest.mock("@/utils/axiosInstance", () => ({ get: jest.fn() }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { error: jest.fn(), success: jest.fn() } }));

const signedOut = Object.assign(new Error("Unauthorized"), { response: { status: 401, data: { message: "Not signed in" } } });

const Status = () => <p>{useAuth().loading ? "checking" : "done"}</p>;

const renderAt = async (path: string) => {
  pathname = path;
  (api.get as jest.Mock).mockRejectedValue(signedOut);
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
});
