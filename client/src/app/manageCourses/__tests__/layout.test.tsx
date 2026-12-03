import { act, fireEvent, render, screen } from "@testing-library/react";
import toast from "react-hot-toast";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { useCourseContext } from "@/context/CourseContext";
import { useAuth } from "@/context/AuthContext";
import Layout from "@/app/manageCourses/[id]/layout";

const push = jest.fn();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: jest.fn() }),
  usePathname: () => "/manageCourses/c1/modules",
}));
jest.mock("@/context/CourseContext", () => ({
  CourseContextProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useCourseContext: jest.fn(),
}));
jest.mock("@/context/AuthContext", () => ({ useAuth: jest.fn(() => ({ user: { demo: false } })) }));
jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { put: jest.fn() } }));
jest.mock("@/utils/handleAxiosError", () => ({ __esModule: true, default: jest.fn() }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { success: jest.fn(), error: jest.fn() } }));
jest.mock("@/app/manageCourses/[id]/CourseNav", () => ({ __esModule: true, default: () => null }));

const renderLayout = async (status: string) => {
  (useCourseContext as jest.Mock).mockReturnValue({
    course: { _id: "c1", title: "Algo", status },
    role: "instructor",
    loadingCourse: false,
  });
  await act(async () => {
    render(<Layout params={Promise.resolve({ id: "c1" })}>page</Layout>);
  });
};

// Holds the status request open so the test decides when it settles
const pendingPut = () => {
  const handle = {} as { resolve: (v: unknown) => void; reject: (e: unknown) => void };
  (api.put as jest.Mock).mockReturnValue(new Promise((resolve, reject) => Object.assign(handle, { resolve, reject })));
  return handle;
};

describe("course status buttons", () => {
  it.each([
    ["Set to Draft", "Setting to Draft...", "Set to Archived", "Draft"],
    ["Set to Archived", "Archiving...", "Set to Draft", "Archived"],
  ])("clicking %s shows progress on that button only", async (clicked, progress, other, status) => {
    pendingPut();
    await renderLayout("Published");
    fireEvent.click(screen.getByRole("button", { name: clicked }));
    expect(screen.getByRole("button", { name: progress })).toBeDisabled();
    expect(screen.getByRole("button", { name: other })).toBeDisabled();
    expect(api.put).toHaveBeenCalledTimes(1);
    expect(api.put).toHaveBeenCalledWith("/courses/status/c1", { status });
  });

  it("reports a failure only through the toast and enables the buttons again", async () => {
    const request = pendingPut();
    await renderLayout("Published");
    fireEvent.click(screen.getByRole("button", { name: "Set to Draft" }));
    const error = new Error("Network Error");
    await act(async () => request.reject(error));
    expect(handleAxiosError).toHaveBeenCalledWith(error);
    expect(screen.queryByText("Network Error")).toBeNull();
    expect(screen.getByRole("button", { name: "Set to Draft" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Set to Archived" })).toBeEnabled();
    expect(push).not.toHaveBeenCalled();
  });

  it.each([
    ["Draft", "Publish Course", "Publishing...", "Published"],
    ["Archived", "Set to Draft", "Setting to Draft...", "Draft"],
  ])("a %s course keeps its single button labels", async (current, idle, progress, next) => {
    const request = pendingPut();
    await renderLayout(current);
    fireEvent.click(screen.getByRole("button", { name: idle }));
    expect(screen.getByRole("button", { name: progress })).toBeDisabled();
    await act(async () => request.resolve({ status: 200, data: {} }));
    expect(toast.success).toHaveBeenCalledWith(`Course status updated to ${next} successfully!`);
    expect(push).toHaveBeenCalledWith("/manageCourses");
  });

  it("disables the buttons for a demo account and says why", async () => {
    (useAuth as jest.Mock).mockReturnValueOnce({ user: { demo: true } });
    await renderLayout("Published");
    expect(screen.getByRole("button", { name: "Set to Draft" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Set to Archived" })).toBeDisabled();
    expect(screen.getByText("The demo course stays published for every visitor.")).toBeInTheDocument();
  });
});
