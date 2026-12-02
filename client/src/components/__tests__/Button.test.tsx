import { fireEvent, render, screen } from "@testing-library/react";
import Button from "../Buttons/Button";

describe("Button", () => {
  it.each(["normal", "hollow"] as const)("a disabled %s button does not animate or click", (appearance) => {
    const onClick = jest.fn();
    render(<Button text="Save" appearance={appearance} disabled onClick={onClick} />);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toBeDisabled();
    expect(button).toHaveClass(
      "disabled:hover:scale-100",
      "disabled:hover:brightness-100",
      "disabled:cursor-not-allowed",
      "disabled:opacity-50"
    );
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("an enabled button keeps the hover effect and fires onClick", () => {
    const onClick = jest.fn();
    render(<Button text="Save" onClick={onClick} />);
    const button = screen.getByRole("button", { name: "Save" });
    expect(button).toBeEnabled();
    expect(button).toHaveClass("button-hover-effect");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
