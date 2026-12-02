import { fireEvent, render, screen } from "@testing-library/react";
import FileChips from "../Files/FileChips";

const longName = "CSCC01_Assignment2_Instructions_final.pdf";
const file = { _id: "f1", filename: longName, contentType: "application/pdf", url: "/files/f1" };

describe("FileChips", () => {
  it("opens a file from its chip and lets a long name wrap", () => {
    const onView = jest.fn();
    render(<FileChips files={[file, { ...file, _id: "f2", filename: "notes.pdf" }]} onView={onView} />);
    const view = screen.getByRole("button", { name: longName });
    fireEvent.click(view);
    expect(onView).toHaveBeenCalledWith(file);
    const name = screen.getByText(longName);
    expect(name.tagName).toBe("SPAN");
    expect(name).toHaveClass("min-w-0", "[overflow-wrap:anywhere]");
    expect(view).toHaveClass("min-w-0", "text-left");
    expect(view.parentElement).toHaveClass("max-w-full", "min-w-0");
    expect(screen.queryByRole("button", { name: `Remove ${longName}` })).toBeNull();
  });

  it("removes a file only with onRemove", () => {
    const onView = jest.fn();
    const onRemove = jest.fn();
    render(<FileChips files={[file]} onView={onView} onRemove={onRemove} />);
    const remove = screen.getByRole("button", { name: `Remove ${longName}` });
    expect(remove).toHaveClass("shrink-0");
    fireEvent.click(remove);
    expect(onRemove).toHaveBeenCalledWith(file);
    expect(onView).not.toHaveBeenCalled();
  });
});
