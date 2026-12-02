import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import Toggle from "../Toggle";

const Wrapper = ({ onSubmit }: { onSubmit: () => void }) => {
  const [on, setOn] = useState(false);
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
      <label htmlFor="t">Has dates</label>
      <Toggle id="t" on={on} onClick={() => setOn((p) => !p)} />
    </form>
  );
};

describe("Toggle", () => {
  it("is a labelled switch that flips by click, label, Space and Enter without submitting", async () => {
    const user = userEvent.setup();
    const onSubmit = jest.fn();
    render(<Wrapper onSubmit={onSubmit} />);
    const toggle = screen.getByRole("switch", { name: "Has dates" });
    expect(toggle).toHaveAttribute("aria-checked", "false");

    await user.tab();
    expect(toggle).toHaveFocus();
    await user.keyboard(" ");
    expect(toggle).toHaveAttribute("aria-checked", "true");
    await user.keyboard("{Enter}");
    expect(toggle).toHaveAttribute("aria-checked", "false");

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "true");
    await user.click(screen.getByText("Has dates"));
    expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("falls back to the label prop for its name", () => {
    render(<Toggle on label="Dates" onClick={() => {}} />);
    expect(screen.getByRole("switch", { name: "Dates" })).toHaveAttribute("aria-checked", "true");
  });
});
