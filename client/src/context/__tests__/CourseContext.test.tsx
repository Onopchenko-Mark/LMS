import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { CourseContextProvider, useCourseContext } from "../CourseContext";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";

jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { get: jest.fn() } }));
jest.mock("@/utils/handleAxiosError", () => ({ __esModule: true, default: jest.fn() }));

const get = api.get as jest.Mock;
let flags: { course: boolean; modules: boolean }[] = [];

// Mirrors the manage layout's gate: the spinner replaces everything below it.
const Gate = ({ children }: { children: React.ReactNode }) => {
  const { loadingCourse, loadingModules } = useCourseContext();
  flags.push({ course: loadingCourse, modules: loadingModules });
  return loadingCourse ? <p>Loading course...</p> : <>{children}</>;
};

const Page = () => {
  const { course, fetchCourse } = useCourseContext();
  const [count, setCount] = useState(0);
  return (
    <>
      <p>{course?.title}</p>
      <p>modules: {course?.modules?.length ?? "none"}</p>
      <p>titles: {course?.modules?.map((m) => m.title ?? "?").join(",")}</p>
      <p>count {count}</p>
      <button onClick={() => setCount((n) => n + 1)}>inc</button>
      <button onClick={() => fetchCourse("c1")}>refresh</button>
      <button onClick={() => fetchCourse("c2")}>other</button>
    </>
  );
};

const serve = (course: object, modules: object[] = [{ _id: "m1" }]) =>
  get.mockImplementation((url: string) => {
    if (url.startsWith("/courses/")) return Promise.resolve({ data: { _id: url.split("/")[2], modules: [], ...course } });
    return Promise.resolve({ data: modules });
  });

const renderLoaded = async () => {
  render(
    <CourseContextProvider id="c1">
      <Gate>
        <Page />
      </Gate>
    </CourseContextProvider>
  );
  await screen.findByText("modules: 1");
};

beforeEach(() => {
  flags = [];
  serve({ title: "Course A", role: "instructor" });
});

describe("CourseContextProvider", () => {
  it("shows the spinner on the first load only", async () => {
    await renderLoaded();
    expect(flags[0]).toEqual({ course: true, modules: true });
    expect(flags.at(-1)).toEqual({ course: false, modules: false });
  });

  it("refreshes the loaded course in place, keeping the page mounted", async () => {
    await renderLoaded();
    fireEvent.click(screen.getByText("inc"));
    fireEvent.click(screen.getByText("inc"));
    flags = [];
    serve({ title: "Course B", role: "instructor" }, [{ _id: "m1" }, { _id: "m2" }]);
    fireEvent.click(screen.getByText("refresh"));
    await screen.findByText("modules: 2");
    expect(screen.getByText("Course B")).toBeInTheDocument();
    expect(screen.getByText("count 2")).toBeInTheDocument();
    expect(flags.some((f) => f.course || f.modules)).toBe(false);
  });

  it("keeps the loaded modules until the refreshed ones arrive", async () => {
    serve({ title: "Course A", role: "instructor" }, [{ _id: "m1", title: "Intro" }]);
    await renderLoaded();
    let release: (value: object) => void = () => {};
    get.mockClear();
    get.mockImplementation((url: string) =>
      url === "/courses/c1"
        ? Promise.resolve({ data: { _id: "c1", title: "Course A", role: "instructor", modules: ["m1", "m2"] } })
        : new Promise((resolve) => (release = resolve))
    );
    fireEvent.click(screen.getByText("refresh"));
    await waitFor(() => expect(get).toHaveBeenCalledWith("/modules/c1"));
    expect(screen.getByText("titles: Intro")).toBeInTheDocument();
    act(() => release({ data: [{ _id: "m1", title: "Intro" }, { _id: "m2", title: "Next" }] }));
    expect(await screen.findByText("titles: Intro,Next")).toBeInTheDocument();
  });

  it("keeps the page as it was when a refresh fails", async () => {
    await renderLoaded();
    fireEvent.click(screen.getByText("inc"));
    flags = [];
    get.mockRejectedValue(new Error("Network Error"));
    fireEvent.click(screen.getByText("refresh"));
    await waitFor(() => expect(handleAxiosError).toHaveBeenCalled());
    expect(screen.getByText("Course A")).toBeInTheDocument();
    expect(screen.getByText("count 1")).toBeInTheDocument();
    expect(flags.some((f) => f.course)).toBe(false);
  });

  it("still shows the spinner while another course loads", async () => {
    await renderLoaded();
    get.mockReturnValue(new Promise(() => {}));
    fireEvent.click(screen.getByText("other"));
    expect(await screen.findByText("Loading course...")).toBeInTheDocument();
  });

  it("does not ask a non-member for the modules", async () => {
    serve({ title: "Open course", role: null });
    render(
      <CourseContextProvider id="c1">
        <Gate>
          <Page />
        </Gate>
      </CourseContextProvider>
    );
    await screen.findByText("Open course");
    expect(get.mock.calls.map(([url]) => url)).toEqual(["/courses/c1"]);
    expect(flags.at(-1)).toEqual({ course: false, modules: false });
  });
});
