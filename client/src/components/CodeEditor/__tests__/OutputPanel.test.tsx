import { render, screen } from "@testing-library/react";
import useEditor from "../EditorContext";
import OutputPanel from "../OutputPanel";

jest.mock("../EditorContext", () => ({ __esModule: true, default: jest.fn() }));

const show = (state: { output: string | null; error?: string | null; notice?: string | null; isRunning?: boolean }) => {
  (useEditor as jest.Mock).mockReturnValue({ error: null, isRunning: false, selectedFile: "starterCode", runCode: jest.fn(), ...state });
  render(<OutputPanel />);
};
const placeholder = "Run your code to check it against the tests.";

describe("OutputPanel", () => {
  it("shows the placeholder before any run", () => {
    show({ output: null });
    expect(screen.getByText(placeholder)).toBeInTheDocument();
    expect(screen.queryByText("The run finished")).toBeNull();
  });

  it("shows a silent successful run as finished with no output", () => {
    show({ output: "" });
    expect(screen.getByText("The run finished")).toBeInTheDocument();
    expect(screen.getByText("(no output)")).toBeInTheDocument();
    expect(screen.queryByText(placeholder)).toBeNull();
  });

  it("shows the output of a successful run", () => {
    show({ output: "hello" });
    expect(screen.getByText("hello")).toBeInTheDocument();
    expect(screen.queryByText("(no output)")).toBeNull();
  });

  it("shows a failed run", () => {
    show({ output: null, error: "boom" });
    expect(screen.getByText("The run failed")).toBeInTheDocument();
    expect(screen.getByText("boom")).toBeInTheDocument();
  });

  it("shows a refused run as not run, not as failed", () => {
    show({ output: null, notice: "New accounts can run code 24 hours after sign-up." });
    expect(screen.getByText("Your code was not run")).toBeInTheDocument();
    expect(screen.getByText("New accounts can run code 24 hours after sign-up.")).toBeInTheDocument();
    expect(screen.queryByText("The run failed")).toBeNull();
  });

  it("shows neither the placeholder nor a result while running", () => {
    show({ output: "", isRunning: true });
    expect(screen.queryByText(placeholder)).toBeNull();
    expect(screen.queryByText("The run finished")).toBeNull();
  });
});
