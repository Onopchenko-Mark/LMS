import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Accept } from "react-dropzone";
import toast from "react-hot-toast";
import FileUpload from "../FileUpload";

jest.mock("react-hot-toast", () => ({ __esModule: true, default: { error: jest.fn() } }));

const Wrapper = (props: { maxFiles?: number; acceptedFiles?: Accept; initial?: File[] }) => {
  const [files, setFiles] = useState<File[]>(props.initial ?? []);
  return <FileUpload files={files} setFiles={setFiles} maxFiles={props.maxFiles} acceptedFiles={props.acceptedFiles} />;
};
const file = (name: string, type = "text/plain") => new File(["x"], name, { type });
const PY = { "text/x-python": [".py"] };
const user = userEvent.setup({ applyAccept: false });

const setup = (props: Parameters<typeof Wrapper>[0] = {}) => {
  const { container } = render(<Wrapper {...props} />);
  const input = container.querySelector('input[type="file"]') as HTMLInputElement;
  return { container, input };
};
const rowNames = () => screen.queryAllByTestId("file-upload-row").map((r) => r.textContent);

describe("FileUpload limits", () => {
  it("replaces the file in a single-file slot", async () => {
    const { input } = setup({ maxFiles: 1 });
    await user.upload(input, file("a.py"));
    await screen.findByText("a.py");
    await user.upload(input, file("b.py"));
    await screen.findByText("b.py");
    expect(rowNames()).toEqual(["b.py"]);
  });

  it("opens a single-select picker only for a single-file slot", () => {
    expect(setup({ maxFiles: 1 }).input).not.toHaveAttribute("multiple");
    expect(setup({ maxFiles: 5 }).input).toHaveAttribute("multiple");
  });

  it("rejects a drop that would exceed the total and keeps the held files", async () => {
    const { input } = setup({ maxFiles: 2 });
    await user.upload(input, file("a.txt"));
    await screen.findByText("a.txt");
    await user.upload(input, [file("b.txt"), file("c.txt")]);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("You can add up to 2 files here."));
    expect(rowNames()).toEqual(["a.txt"]);
  });

  it("appends without a limit", async () => {
    const { input } = setup();
    await user.upload(input, file("a.txt"));
    await screen.findByText("a.txt");
    await user.upload(input, file("b.txt"));
    await screen.findByText("b.txt");
    expect(rowNames()).toEqual(["a.txt", "b.txt"]);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("blocks a total over 9 MB", async () => {
    const { input } = setup();
    await user.upload(input, new File([new Uint8Array(9 * 1024 * 1024 + 1)], "big.bin"));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("9 MB")));
    expect(rowNames()).toEqual([]);
  });
});

describe("FileUpload rejected files", () => {
  it("explains a wrong file type", async () => {
    const { input } = setup({ acceptedFiles: PY, maxFiles: 1 });
    await user.upload(input, file("notes.txt"));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("notes.txt was not added: only .py files are accepted."));
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(rowNames()).toEqual([]);
  });

  it("counts several wrong types", async () => {
    const { input } = setup({ acceptedFiles: PY });
    await user.upload(input, [file("a.txt"), file("b.txt")]);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("2 files were not added: only .py files are accepted."));
  });

  it("explains too many files in one drop", async () => {
    const { input } = setup({ maxFiles: 2 });
    await user.upload(input, [file("a.txt"), file("b.txt"), file("c.txt")]);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("You can add up to 2 files at a time."));
    expect(rowNames()).toEqual([]);
  });

  it("uses single-file wording when two files are dropped on a single-file slot", async () => {
    const { container } = setup({ maxFiles: 1 });
    const files = [file("a.py"), file("b.py")];
    fireEvent.drop(container.firstChild as Element, {
      dataTransfer: { files, types: ["Files"], items: files.map((f) => ({ kind: "file", type: f.type, getAsFile: () => f })) },
    });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Only one file can be added here."));
    expect(rowNames()).toEqual([]);
  });

  it("keeps accepted files from a mixed drop", async () => {
    const { input } = setup({ acceptedFiles: PY });
    await user.upload(input, [file("a.py", "text/x-python"), file("notes.txt")]);
    await screen.findByText("a.py");
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith("notes.txt was not added: only .py files are accepted.");
  });

  it("shows no toast when nothing is rejected", async () => {
    const { input } = setup({ acceptedFiles: PY });
    await user.upload(input, file("a.py", "text/x-python"));
    await screen.findByText("a.py");
    expect(toast.error).not.toHaveBeenCalled();
  });
});

describe("FileUpload rows with repeated names", () => {
  const a = file("a.txt");
  const x = file("x.txt");
  const r1 = file("report.pdf", "application/pdf");
  const r2 = file("report.pdf", "application/pdf");

  it("renders one row per file without a duplicate key warning", () => {
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    render(<FileUpload files={[a, r1, r2]} setFiles={jest.fn()} />);
    expect(rowNames()).toEqual(["a.txt", "report.pdf", "report.pdf"]);
    expect(spy.mock.calls.some(([msg]) => String(msg).includes("same key"))).toBe(false);
    spy.mockRestore();
  });

  it("leaves no stale row when a file before same-named files is removed", () => {
    const { rerender } = render(<FileUpload files={[a, r1, r2]} setFiles={jest.fn()} />);
    rerender(<FileUpload files={[r1, r2]} setFiles={jest.fn()} />);
    expect(rowNames()).toEqual(["report.pdf", "report.pdf"]);
  });

  it("removes the right row when duplicates are separated", () => {
    const { rerender } = render(<FileUpload files={[r1, x, r2]} setFiles={jest.fn()} />);
    rerender(<FileUpload files={[x, r2]} setFiles={jest.fn()} />);
    expect(rowNames()).toEqual(["x.txt", "report.pdf"]);
  });

  it("clicking X removes exactly that file", async () => {
    setup({ initial: [a, r1, r2] });
    await user.click(screen.getAllByTestId("file-upload-row")[0].querySelectorAll("svg")[1]);
    expect(rowNames()).toEqual(["report.pdf", "report.pdf"]);
  });
});
