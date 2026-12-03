import { act, render } from "@testing-library/react";
import { AxiosError, AxiosResponse } from "axios";
import api from "@/utils/axiosInstance";
import useEditor, { CodeEditorState, EditorContextProvider } from "../EditorContext";

jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { get: jest.fn(), patch: jest.fn(), post: jest.fn() } }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { error: jest.fn(), success: jest.fn() } }));
jest.mock("@/context/CourseContext", () => ({ useCourseContext: () => ({ role: "instructor" }) }));
jest.mock("@monaco-editor/react", () => ({}));
jest.mock("monaco-editor", () => ({}));

let ctx: CodeEditorState;
const Probe = () => {
  ctx = useEditor();
  return null;
};

// A stand-in for Monaco: typing sets `value` and calls onChange
let value = "";
const fakeEditor = { getValue: () => value, setValue: jest.fn((v: string) => (value = v)) };
const type = (text: string) => {
  value = text;
  act(() => ctx.onChange());
};
const select = (file: CodeEditorState["selectedFile"]) => act(() => ctx.setSelectedFile(file));

beforeEach(async () => {
  value = "";
  (api.get as jest.Mock).mockResolvedValue({
    data: { _id: "e1", course: "c1", language: "python", title: "T", description: "d0", starterCode: "s0", testingCode: "t0" },
  });
  (api.patch as jest.Mock).mockResolvedValue({ data: {} });
  render(<EditorContextProvider><Probe /></EditorContextProvider>);
  await act(async () => {
    ctx.handleMount(fakeEditor as never, {} as never);
    await ctx.fetchExercise("c1", "e1");
  });
});

describe("saving", () => {
  it("makes the saved code the new baseline", async () => {
    type("s1");
    expect(ctx.isFileEdited).toBe(true);
    await act(() => ctx.saveCode());
    expect(api.patch).toHaveBeenCalledWith("/courses/c1/exercises/e1", { starterCode: "s1" });
    expect(ctx.isFileEdited).toBe(false);
    type("s2");
    act(() => ctx.revertChanges());
    expect(fakeEditor.setValue).toHaveBeenLastCalledWith("s1");
    expect(ctx.exercise?.starterCode).toBe("s1");
  });

  it("makes the saved description the new baseline", async () => {
    select("description");
    type("d1");
    await act(() => ctx.saveDescription());
    expect(api.patch).toHaveBeenCalledWith("/courses/c1/exercises/e1", { description: "d1" });
    expect(ctx.isFileEdited).toBe(false);
  });

  it("keeps another file's unsaved edit flagged", async () => {
    type("s1");
    select("testingCode");
    type("t1");
    await act(() => ctx.saveCode());
    select("starterCode");
    expect(ctx.isFileEdited).toBe(true);
  });

  it("keeps the old baseline when the save fails", async () => {
    (api.patch as jest.Mock).mockRejectedValue(new Error("down"));
    type("s1");
    await act(() => ctx.saveCode());
    expect(ctx.isFileEdited).toBe(true);
    act(() => ctx.revertChanges());
    expect(fakeEditor.setValue).toHaveBeenLastCalledWith("s0");
  });
});

describe("reverting", () => {
  it("restores only the selected file and makes no request", () => {
    select("testingCode");
    type("t EDIT");
    select("starterCode");
    type("s EDIT");
    act(() => ctx.revertChanges());
    expect(ctx.exercise).toMatchObject({ starterCode: "s0", testingCode: "t EDIT" });
    expect(ctx.isFileEdited).toBe(false);
    select("testingCode");
    expect(ctx.isFileEdited).toBe(true);
    expect(api.patch).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
  });
});

describe("running", () => {
  const runWith = async (data: object) => {
    (api.post as jest.Mock).mockResolvedValue({ data });
    value = "code";
    await act(() => ctx.runCode());
  };

  it("tells a silent successful run apart from no run", async () => {
    expect(ctx.output).toBeNull();
    await runWith({ stage: "run", ok: true, output: "", exitCode: 0, signal: null });
    expect(api.post).toHaveBeenCalledWith("/courses/c1/exercises/e1/run", { code: "code", file: "starterCode" });
    expect(ctx.output).toBe("");
    await runWith({ stage: "run", ok: true, output: "hi\n", exitCode: 0, signal: null });
    expect(ctx.output).toBe("hi");
  });

  it("shows a failed run as an error", async () => {
    await runWith({ stage: "run", ok: false, output: "", exitCode: 1, signal: null });
    expect(ctx.output).toBeNull();
    expect(ctx.error).toBe("The run failed (exit code 1)");
  });

  it("shows a refused run (403, 429) as a notice and other errors as a failed run", async () => {
    const refuse = (status: number, message: string) =>
      (api.post as jest.Mock).mockRejectedValueOnce(
        new AxiosError("", "", undefined, undefined, { status, data: { message } } as AxiosResponse)
      );
    value = "code";
    for (const status of [403, 429]) {
      refuse(status, `refused ${status}`);
      await act(() => ctx.runCode());
      expect([ctx.notice, ctx.error]).toEqual([`refused ${status}`, null]);
    }
    refuse(503, "Code runner unavailable");
    await act(() => ctx.runCode());
    expect([ctx.notice, ctx.error]).toEqual([null, "Code runner unavailable"]);
  });
});
