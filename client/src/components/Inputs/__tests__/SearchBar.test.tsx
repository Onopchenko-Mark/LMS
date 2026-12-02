import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SearchBar from "../SearchBar";

const renderBar = (onClick = jest.fn()) => {
  render(<SearchBar placeholder="Find a course" value="" onChange={() => {}} onClick={onClick} />);
  return onClick;
};

describe("SearchBar", () => {
  it("searches when Enter is pressed in the input", async () => {
    const onClick = renderBar();
    await userEvent.type(screen.getByPlaceholderText("Find a course"), "{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("searches once per click on the Search button", async () => {
    const onClick = renderBar();
    await userEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("is a search form with a submit button, the label text style and a focus outline", () => {
    renderBar();
    const input = screen.getByPlaceholderText("Find a course");
    expect(screen.getByRole("search")).toBe(input.parentElement);
    expect(screen.getByRole("button", { name: "Search" })).toHaveAttribute("type", "submit");
    expect(input).toHaveClass("label");
    expect(input).not.toHaveClass("label-reg");
    expect(input.parentElement).toHaveClass(
      "focus-within:outline",
      "focus-within:outline-2",
      "focus-within:outline-offset-2",
      "focus-within:outline-lms-purple-500"
    );
  });
});
