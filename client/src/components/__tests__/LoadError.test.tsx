import { fireEvent, render, screen } from "@testing-library/react";
import LoadError from "../LoadError";

describe("LoadError", () => {
  it("says what failed and retries", () => {
    const onRetry = jest.fn();
    render(<LoadError text="Could not load deadlines." onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Could not load deadlines.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
