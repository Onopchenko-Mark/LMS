import { act, renderHook, waitFor } from "@testing-library/react";
import toast from "react-hot-toast";
import api from "@/utils/axiosInstance";
import useDeadlines from "../useDeadlines";
import useLoadCourses from "../useLoadCourses";

jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { get: jest.fn() } }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { error: jest.fn() } }));

const get = api.get as jest.Mock;
const boom = Object.assign(new Error("boom"), { response: { status: 500, data: { message: "boom" } } });
const list = [{ _id: "d1" }];

describe("useDeadlines", () => {
  it("reports a failed first load and loads again on retry", async () => {
    get.mockRejectedValueOnce(boom).mockResolvedValueOnce({ data: list });
    const { result } = renderHook(() => useDeadlines());
    await waitFor(() => expect(result.current.failed).toBe(true));
    expect(result.current.deadlines).toBeNull();
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.deadlines).toEqual(list));
    expect(result.current.failed).toBe(false);
    expect(get).toHaveBeenCalledTimes(2);
  });

  it("keeps a loaded list when a reload fails", async () => {
    get.mockResolvedValueOnce({ data: list }).mockRejectedValueOnce(boom);
    const { result, rerender } = renderHook(({ version }) => useDeadlines("c1", 60, version), { initialProps: { version: 0 } });
    await waitFor(() => expect(result.current.deadlines).toEqual(list));
    rerender({ version: 1 });
    await waitFor(() => expect(result.current.failed).toBe(true));
    expect(result.current.deadlines).toEqual(list);
  });
});

describe("useLoadCourses", () => {
  const load = () => renderHook(() => useLoadCourses({ coursesType: "enrolled" }));

  it("loads the courses, an empty list included, without failing", async () => {
    get.mockResolvedValue({ data: [] });
    const { result } = load();
    await waitFor(() => expect(result.current.loadingCourses).toBe(false));
    expect(result.current.failed).toBe(false);
    expect(get).toHaveBeenCalledWith("/courses/enrolled");
  });

  it("fails on a server error and recovers on refetch", async () => {
    get.mockRejectedValueOnce(boom).mockResolvedValueOnce({ data: [{ _id: "c1", title: "Intro" }] });
    const { result } = load();
    await waitFor(() => expect(result.current.failed).toBe(true));
    expect(result.current.loadingCourses).toBe(false);
    expect(toast.error).toHaveBeenCalledTimes(1);
    await act(() => result.current.refetch());
    expect(result.current.failed).toBe(false);
    expect(result.current.courses).toHaveLength(1);
  });

  it("does not fail when signed out (the login redirect is already on its way)", async () => {
    get.mockRejectedValue(Object.assign(new Error("Unauthorized"), { signedOut: true }));
    const { result } = load();
    await waitFor(() => expect(result.current.loadingCourses).toBe(false));
    expect(result.current.failed).toBe(false);
    expect(toast.error).not.toHaveBeenCalled();
  });
});
