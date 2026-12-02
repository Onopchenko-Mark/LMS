import { fireEvent, render, screen } from "@testing-library/react";
import FileView from "../FileView";

const file = (filename: string, contentType: string) => ({ _id: "f1", filename, contentType, url: "/api/files/f1" });

afterEach(() => {
  document.body.style.overflow = "";
});

describe("FileView", () => {
  it.each([
    ["hello.py", "text/plain"],
    ["notes.pdf", "application/pdf"],
  ])("shows %s on an opaque, inset sheet", (filename, contentType) => {
    render(<FileView file={file(filename, contentType)} setIsViewing={jest.fn()} />);
    const frame = screen.getByTitle(filename);
    expect(frame.tagName).toBe("IFRAME");
    expect(frame).toHaveClass("bg-white");
    expect(frame.getAttribute("src")).toMatch(/\/api\/files\/f1$/);
    expect(frame.parentElement).toHaveClass("p-4");
  });

  it("offers a download for files it cannot show, and Back to Course closes it", () => {
    const setIsViewing = jest.fn();
    const { container } = render(<FileView file={file("data.zip", "application/zip")} setIsViewing={setIsViewing} />);
    expect(container.querySelector("iframe")).toBeNull();
    expect(screen.getByText("Download data.zip")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Back to Course"));
    expect(setIsViewing).toHaveBeenCalledWith(false);
  });

  it("locks body scroll while open and restores it on close", () => {
    document.body.style.overflow = "scroll";
    const { unmount } = render(<FileView file={file("data.zip", "application/zip")} setIsViewing={jest.fn()} />);
    expect(document.body.style.overflow).toBe("hidden");
    unmount();
    expect(document.body.style.overflow).toBe("scroll");
  });
});
