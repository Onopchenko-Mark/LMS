import { fireEvent, render, screen } from "@testing-library/react";
import Modal from "../layouts/Modal";
import FileView from "../Files/FileView";

const open = (title = "T") => render(<Modal title={title} closeModal={jest.fn()}>body</Modal>);
const card = (title = "T") => screen.getByRole("heading", { name: title }).parentElement!;

afterEach(() => {
  document.body.style.overflow = "";
});

describe("Modal", () => {
  it("renders a card that fits phones, with a side margin on the overlay", () => {
    open();
    expect(card()).toHaveClass("w-full", "max-w-xl", "px-6", "sm:px-12", "overscroll-contain");
    expect(card()).not.toHaveClass("px-24", "w-[40vw]");
    expect(card().parentElement).toHaveClass("fixed", "px-4", "z-[60]");
  });

  it("renders into document.body, outside a sticky ancestor", () => {
    render(
      <nav className="sticky" data-testid="nav">
        <Modal title="T" closeModal={jest.fn()}>body</Modal>
      </nav>
    );
    expect(screen.getByTestId("nav")).not.toContainElement(screen.getByText("T"));
    expect(card().parentElement!.parentElement).toBe(document.body);
  });

  it("fires the close and footer handlers through the portal", () => {
    const closeModal = jest.fn();
    const onClick = jest.fn();
    render(<Modal title="T" closeModal={closeModal} footer={<button onClick={onClick}>Go</button>}>body</Modal>);
    fireEvent.click(screen.getByRole("button", { name: "close" }));
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(closeModal).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("locks body scroll while open and restores the previous value on close", () => {
    document.body.style.overflow = "scroll";
    const { unmount } = open();
    expect(document.body.style.overflow).toBe("hidden");
    unmount();
    expect(document.body.style.overflow).toBe("scroll");
    expect(screen.queryByText("T")).toBeNull();
  });

  it("stays locked until the last overlay closes, in either order", () => {
    for (const firstClosed of [0, 1]) {
      const overlays = [
        open("A"),
        render(<FileView file={{ _id: "f1", filename: "a.pdf", contentType: "application/pdf", url: "/f1" }} setIsViewing={jest.fn()} />),
      ];
      overlays[firstClosed].unmount();
      expect(document.body.style.overflow).toBe("hidden");
      overlays[1 - firstClosed].unmount();
      expect(document.body.style.overflow).toBe("");
    }
  });
});
