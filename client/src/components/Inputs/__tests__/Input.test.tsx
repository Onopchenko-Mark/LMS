import { render, screen } from "@testing-library/react";
import Input from "../Input";

describe("Input", () => {
  it("should render a text input", () => {
    render(<Input type="text" label="TestInput" name="test" />);
    const input = screen.getByRole("textbox");
    expect(input).toBeInTheDocument();
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveAttribute("name", "test");
  });
});
