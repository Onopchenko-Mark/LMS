import { render } from "@testing-library/react";
import { Editor } from "@monaco-editor/react";
import useEditor from "../EditorContext";
import EditorPanel from "../EditorPanel";

jest.mock("@monaco-editor/react", () => ({ Editor: jest.fn(() => null), loader: { config: jest.fn() } }));
jest.mock("../EditorContext", () => ({ __esModule: true, default: jest.fn() }));
jest.mock("../SaveButton", () => () => null);
jest.mock("../RevertButton", () => () => null);
jest.mock("../theme", () => ({ defineTheme: jest.fn(), THEME_NAME: "t" }));
jest.mock("@/context/CourseContext", () => ({ useCourseContext: () => ({ role: "instructor" }) }));

const model = (authority: string, path: string) => ({ uri: { scheme: "inmemory", authority, path }, dispose: jest.fn() });
const models = [model("exercise", "/e1/starterCode"), model("exercise", "/e1/testingCode"), model("exercise", "/e2/starterCode"), model("model", "/1")];
const monaco = { editor: { getModels: () => models } };
const exercise = (_id: string) => ({ _id, courseId: "c1", title: "T", language: "python", description: "d", starterCode: "s", testingCode: "t", ReadMe: "r" });

const panel = (state: object) => {
  (useEditor as jest.Mock).mockReturnValue({ exercise: exercise("e1"), isFileEdited: false, onChange: jest.fn(), isInstructor: true, selectedFile: "starterCode", handleMount: jest.fn(), monaco, ...state });
  return <EditorPanel />;
};
const editorProps = () => (Editor as unknown as jest.Mock).mock.calls.at(-1)[0];
const disposed = () => models.map((m) => m.dispose.mock.calls.length > 0);

describe("EditorPanel", () => {
  it("gives each file of each exercise its own model path", () => {
    const { rerender } = render(panel({}));
    expect(editorProps()).toMatchObject({ path: "inmemory://exercise/e1/starterCode", value: "s" });
    rerender(panel({ selectedFile: "testingCode" }));
    expect(editorProps()).toMatchObject({ path: "inmemory://exercise/e1/testingCode", value: "t" });
    rerender(panel({ exercise: exercise("e2") }));
    expect(editorProps().path).toBe("inmemory://exercise/e2/starterCode");
  });

  it("disposes only this exercise's models on unmount", () => {
    render(panel({})).unmount();
    expect(disposed()).toEqual([true, true, false, false]);
  });

  it("disposes the old exercise's models when the exercise changes", () => {
    const { rerender } = render(panel({}));
    rerender(panel({ exercise: exercise("e2") }));
    expect(disposed()).toEqual([true, true, false, false]);
  });

  it("does nothing before Monaco is ready", () => {
    render(panel({ monaco: null })).unmount();
    expect(disposed()).toEqual([false, false, false, false]);
  });
});
