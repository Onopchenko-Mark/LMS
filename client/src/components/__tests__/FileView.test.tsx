import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FileView from "../Files/FileView";

describe("FileView", () => {
  it("focuses Back to Course on open and closes on Enter", async () => {
    const setIsViewing = jest.fn();
    render(<FileView file={{ _id: "f1", filename: "notes.pdf", contentType: "application/pdf", url: "/files/f1" }} setIsViewing={setIsViewing} />);
    const back = screen.getByRole("button", { name: "Back to Course" });
    expect(back).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(setIsViewing).toHaveBeenCalledWith(false);
  });
});
