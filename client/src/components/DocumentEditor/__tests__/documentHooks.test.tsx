import { act, render, renderHook } from "@testing-library/react";
import toast from "react-hot-toast";
import type Quill from "quill";
import type { DocumentCursor, DocumentSocket } from "@/schema/document.types";
import userColor from "@/utils/userColor";
import CursorsLayer from "../CursorsLayer";
import useCarets, { OWN_CARET_COLOR } from "../useCarets";
import useDocumentSession from "../useDocumentSession";
import usePresence from "../usePresence";

jest.mock("react-hot-toast", () => ({ __esModule: true, default: { error: jest.fn() } }));

type Fn = (...args: unknown[]) => void;
function fakeSocket() {
  const handlers: Record<string, Fn[]> = {};
  const emit = jest.fn((...args: unknown[]) => (args.at(-1) as Fn)());
  const s = {
    on: (event: string, fn: Fn) => ((handlers[event] ??= []).push(fn), s),
    off: (event: string, fn: Fn) => ((handlers[event] = (handlers[event] ?? []).filter((h) => h !== fn)), s),
    timeout: () => ({ emit }),
    emit,
    count: (event: string) => handlers[event]?.length ?? 0,
    fire: (event: string, ...args: unknown[]) => act(() => handlers[event]?.forEach((fn) => fn(...args))),
  };
  return s;
}
const asSocket = (s: ReturnType<typeof fakeSocket>) => s as unknown as DocumentSocket;
const loadDoc = { _id: "doc1", role: "student", title: "Notes", data: { ops: [] }, version: 1 };

describe("useDocumentSession", () => {
  it("blocks on an error before the document loads and only toasts one after", () => {
    const socket = fakeSocket();
    const { result } = renderHook(() => useDocumentSession(asSocket(socket)));
    socket.fire("load-document", loadDoc);
    socket.fire("document-error", "Invalid request");
    expect(toast.error).toHaveBeenCalledWith("Invalid request");
    expect(result.current.blocked).toBe(false);
    socket.fire("document-revoked");
    expect(result.current.blocked).toBe(true);

    const fresh = fakeSocket();
    const { result: other } = renderHook(() => useDocumentSession(asSocket(fresh)));
    fresh.fire("document-error", "You do not have access to this document");
    expect(other.current.blocked).toBe(true);
  });

  it("syncs the title both ways, sending only while admitted and within the limit", () => {
    const socket = fakeSocket();
    const { result } = renderHook(() => useDocumentSession(asSocket(socket)));
    act(() => result.current.changeTitle("Early"));
    expect(socket.emit).not.toHaveBeenCalled();

    socket.fire("load-document", loadDoc);
    expect(result.current).toMatchObject({ title: "Notes", role: "student", editable: true });
    socket.fire("document-title-updated", "Renamed");
    expect(result.current.title).toBe("Renamed");
    act(() => result.current.changeTitle("x".repeat(250)));
    expect(result.current.title).toHaveLength(200);
    expect(socket.emit).toHaveBeenCalledWith("update-title", "x".repeat(200), expect.any(Function));

    socket.fire("disconnect", "transport close");
    expect(result.current.editable).toBe(false);
  });

  it("removes its listeners when unmounted", () => {
    const socket = fakeSocket();
    const { unmount } = renderHook(() => useDocumentSession(asSocket(socket)));
    expect(socket.count("load-document")).toBe(1);
    unmount();
    expect(socket.count("load-document")).toBe(0);
    expect(socket.count("disconnect")).toBe(0);
  });
});

describe("usePresence", () => {
  it("lists the other users and their cursors once the user is known, never this user", () => {
    const socket = fakeSocket();
    const { result, rerender } = renderHook(({ userId }) => usePresence(asSocket(socket), userId), {
      initialProps: { userId: null as string | null },
    });
    expect(socket.count("active-users")).toBe(0);
    rerender({ userId: "u1" });
    const me = { userId: "u1", username: "Me" };
    const ann = { userId: "u2", username: "Ann" };
    socket.fire("active-users", [me, ann]);
    socket.fire("receive-cursors", [{ ...me, cursorIndex: 1 }, { ...ann, cursorIndex: 4 }]);
    expect(result.current.activeUsers).toEqual([ann]);
    expect(result.current.cursors).toEqual([{ ...ann, cursorIndex: 4 }]);
  });
});

describe("useCarets", () => {
  const rect = (top: number, left: number) => ({ top, left }) as DOMRect;
  function fakeQuill(selection: number | null) {
    const container = document.createElement("div");
    container.getBoundingClientRect = () => rect(50, 10);
    return {
      container,
      getSelection: () => (selection === null ? null : { index: selection, length: 0 }),
      getBounds: (index: number) => {
        if (index === 99) throw new Error("no leaf");
        return { top: index, left: index * 2, height: 18 };
      },
    } as unknown as Quill;
  }
  const layer = document.createElement("div");
  layer.getBoundingClientRect = () => rect(0, 0);
  const layerRef = { current: layer };
  const ann: DocumentCursor = { userId: "u2", username: "Ann", cursorIndex: 5 };

  it("places the others' carets and this user's own, skipping one Quill cannot place", () => {
    const quillRef = { current: fakeQuill(3) };
    const cursors = [ann, { userId: "u3", username: "Bo", cursorIndex: 99 }];
    const { result } = renderHook(() => useCarets(quillRef, layerRef, cursors, 3, "u1"));
    expect(result.current).toEqual([
      { key: "0:u2", label: "Ann", color: userColor("Ann"), own: false, top: 55, left: 19, height: 18 },
      { key: "own", label: "You", color: OWN_CARET_COLOR, own: true, top: 53, left: 15, height: 18 },
    ]);

    const { container } = render(<CursorsLayer carets={result.current} layerRef={{ current: null }} />);
    const own = container.querySelector(".cursor-indicator.own") as HTMLElement;
    expect(own).toHaveTextContent("You");
    expect(own.style).toMatchObject({ top: "53px", left: "15px", height: "18px" });
    expect(container.querySelectorAll(".cursor-indicator")).toHaveLength(2);
  });

  it("draws no own caret without focus and measures again after a resize", () => {
    jest.useFakeTimers();
    const quillRef = { current: fakeQuill(null) };
    const cursors = [ann];
    const { result } = renderHook(() => useCarets(quillRef, layerRef, cursors, null, "u1"));
    expect(result.current.map((c) => c.label)).toEqual(["Ann"]);
    layer.getBoundingClientRect = () => rect(20, 0);
    act(() => {
      window.dispatchEvent(new Event("resize"));
      jest.advanceTimersByTime(200);
    });
    expect(result.current[0].top).toBe(35);
    jest.useRealTimers();
  });
});
