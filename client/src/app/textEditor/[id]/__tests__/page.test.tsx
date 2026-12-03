import { act, render, screen, waitFor } from "@testing-library/react";
import Delta from "quill-delta";
import toast from "react-hot-toast";
import { io } from "socket.io-client";
import { EDITOR_FORMATS } from "@/utils/editorFormats";

type Fn = (...args: unknown[]) => void;

// Stands in for Quill (ESM, and needs a real browser): records handlers and keeps contents as a Delta.
class MockQuill {
  static last: MockQuill;
  static upload = jest.fn();
  static import = () => ({ DEFAULTS: { handler: MockQuill.upload } });
  handlers: Record<string, Fn[]> = {};
  contents = new Delta();
  root = document.createElement("div");
  container = document.createElement("div");
  disable = jest.fn();
  enable = jest.fn();
  constructor(_el: HTMLElement, public options: { formats: string[]; modules: { uploader: { handler: Fn } } }) {
    MockQuill.last = this;
  }
  on(event: string, fn: Fn) {
    (this.handlers[event] ??= []).push(fn);
  }
  setText(text: string) {
    this.contents = new Delta().insert(text);
  }
  setContents(d: Delta) {
    this.contents = new Delta(d.ops);
  }
  updateContents(d: Delta) {
    this.contents = this.contents.compose(new Delta(d.ops));
  }
  getContents() {
    return this.contents;
  }
  getSelection() {
    return null;
  }
  getLength() {
    return this.contents.length();
  }
  setSelection() {}
  getBounds() {
    return null;
  }
  // A user edit, as Quill reports it.
  type(change: Delta) {
    const old = this.contents;
    this.contents = old.compose(change);
    this.handlers["text-change"].forEach((fn) => fn(change, old, "user"));
  }
}

jest.mock("quill", () => ({ __esModule: true, default: MockQuill }));
jest.mock("next/navigation", () => ({ useParams: () => ({ id: "doc1" }) }));
jest.mock("react-hot-toast", () => ({ __esModule: true, default: { error: jest.fn() } }));
jest.mock("socket.io-client", () => ({ io: jest.fn() }));
const mockSessionEnded = jest.fn();
jest.mock("@/context/AuthContext", () => ({ useAuth: () => ({ sessionEnded: mockSessionEnded }) }));

function fakeSocket() {
  const handlers: Record<string, Fn[]> = {};
  const s = {
    connected: false,
    active: true,
    on: (event: string, fn: Fn) => ((handlers[event] ??= []).push(fn), s),
    off: (event: string, fn?: Fn) => ((handlers[event] = fn ? (handlers[event] ?? []).filter((h) => h !== fn) : []), s),
    emit: jest.fn(),
    disconnect: jest.fn(),
    fire: (event: string, ...args: unknown[]) => act(() => handlers[event]?.forEach((fn) => fn(...args))),
  };
  return s;
}

let Page: React.ComponentType;
let socket: ReturnType<typeof fakeSocket>;
beforeAll(async () => {
  process.env.NEXT_PUBLIC_SOCKET_URL = "http://localhost:8080";
  Page = (await import("../page")).default;
});
beforeEach(() => {
  socket = fakeSocket();
  (io as jest.Mock).mockReturnValue(socket);
});

const loadDoc = { _id: "doc1", role: "student", title: "Notes", data: { ops: [{ insert: "X\n" }] }, version: 3 };
const sent = (event: string) => socket.emit.mock.calls.filter(([e]) => e === event);
async function openEditor() {
  const view = render(<Page />);
  socket.connected = true;
  socket.fire("connect");
  socket.fire("user-info", { id: "u1" });
  await waitFor(() => expect(socket.emit).toHaveBeenCalledWith("get-document", "doc1"));
  socket.fire("load-document", loadDoc);
  return view;
}

describe("TextEditorPage", () => {
  it("shows a spinner, not empty editor controls, until the document loads", () => {
    render(<Page />);
    expect(screen.getByText("Loading document...")).toBeInTheDocument();
    expect(screen.getByRole("textbox").closest(".hidden")).not.toBeNull();
    expect(socket.emit).not.toHaveBeenCalled();
  });

  it("says it is retrying while the server cannot be reached, and asks for user info on every connect", () => {
    render(<Page />);
    socket.fire("connect_error", new Error("websocket error"));
    expect(screen.getByText("Cannot connect to the server. Retrying...")).toBeInTheDocument();
    socket.connected = true;
    socket.fire("connect");
    socket.fire("connect");
    expect(screen.getByText("Loading document...")).toBeInTheDocument();
    expect(sent("request-user-info")).toHaveLength(2);
  });

  it("sends a connection the server refuses or signs out to log in", () => {
    render(<Page />);
    socket.fire("connect_error", new Error("websocket error"));
    expect(mockSessionEnded).not.toHaveBeenCalled();
    socket.active = false;
    socket.fire("connect_error", new Error("unauthorized"));
    expect(mockSessionEnded).toHaveBeenCalledTimes(1);
    socket.fire("disconnect", "io server disconnect");
    expect(mockSessionEnded).toHaveBeenCalledTimes(2);
  });

  it("shows the blocked screen when the document is refused", () => {
    render(<Page />);
    socket.connected = true;
    socket.fire("connect");
    socket.fire("document-error", "You do not have access to this document");
    expect(screen.getByText("This document is not available")).toBeInTheDocument();
    expect(screen.queryByText("Loading document...")).toBeNull();
  });

  it("registers no video embed and checks image sizes before inserting", async () => {
    await openEditor();
    const quill = MockQuill.last;
    expect(quill.options.formats).toEqual(EDITOR_FORMATS);
    const upload = quill.options.modules.uploader.handler;
    upload.call({ quill }, { index: 0, length: 0 }, [{ size: 2 * 1024 * 1024 }]);
    expect(toast.error).toHaveBeenCalledWith(expect.stringMatching(/1 MB or smaller/));
    expect(MockQuill.upload).not.toHaveBeenCalled();
    upload.call({ quill }, { index: 0, length: 0 }, [{ size: 1000 }]);
    expect(MockQuill.upload).toHaveBeenCalledTimes(1);
  });

  it("sends versioned changes, goes read-only on a drop and rebases unacknowledged edits on rejoin", async () => {
    await openEditor();
    const quill = MockQuill.last;
    expect(screen.getByRole("textbox")).toHaveValue("Notes");
    expect(screen.getByRole("textbox")).toBeEnabled();
    quill.type(new Delta().insert("a"));
    expect(sent("send-changes")).toEqual([["send-changes", { version: 3, ops: [{ insert: "a" }] }, expect.any(Function)]]);

    socket.connected = false;
    socket.fire("disconnect", "transport close");
    expect(screen.getByRole("status")).toHaveTextContent("Connection lost. Reconnecting...");
    expect(screen.getByRole("textbox")).toBeDisabled();
    expect(quill.disable).toHaveBeenCalled();

    socket.emit.mockClear();
    socket.connected = true;
    socket.fire("connect");
    expect(socket.emit).toHaveBeenCalledWith("get-document", "doc1");
    socket.fire("load-document", { ...loadDoc, data: { ops: [{ insert: "YX\n" }] }, version: 4 });
    expect(quill.contents.ops).toEqual([{ insert: "YaX\n" }]);
    expect(sent("send-changes")).toEqual([["send-changes", { version: 4, ops: [{ retain: 1 }, { insert: "a" }] }, expect.any(Function)]]);
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByRole("textbox")).toBeEnabled();
  });

  it("applies remote changes transformed past its own pending edit", async () => {
    await openEditor();
    const quill = MockQuill.last;
    quill.type(new Delta().retain(1).insert("a"));
    socket.fire("receive-changes", { version: 4, ops: [{ insert: "b" }] });
    expect(quill.contents.ops).toEqual([{ insert: "bXa\n" }]);
  });

  it("waits for pending edits to be acknowledged before disconnecting on leave", async () => {
    const { unmount } = await openEditor();
    MockQuill.last.type(new Delta().insert("a"));
    const ack = sent("send-changes")[0][2] as (version: number) => void;
    unmount();
    expect(socket.disconnect).not.toHaveBeenCalled();
    ack(4);
    expect(socket.disconnect).toHaveBeenCalledTimes(1);
  });

  it("disconnects right away when leaving with nothing pending", async () => {
    const { unmount } = await openEditor();
    unmount();
    expect(socket.disconnect).toHaveBeenCalledTimes(1);
  });
});
