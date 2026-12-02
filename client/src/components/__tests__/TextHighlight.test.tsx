import { render, screen } from "@testing-library/react";
import TextHighlight from "../TextHighlight";

describe("TextHighlight", () => {
  it.each([
    ["green", "Beginner", "text-green-800", "bg-green-100"],
    ["yellow", "Intermediate", "text-amber-800", "bg-amber-100"],
    ["red", "Advanced", "text-[#A52310]", "bg-[#DB3920]/30"],
  ] as const)("renders the %s variant with readable colors", (color, text, textClass, bgClass) => {
    render(<TextHighlight color={color} text={text} />);
    const label = screen.getByText(text);
    expect(label).toHaveClass("label", textClass);
    expect(label.parentElement).toHaveClass(bgClass);
    expect(label.parentElement?.className).not.toContain("backdrop-blur-blur");
  });
});
