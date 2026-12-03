import { render, screen } from "@testing-library/react";
import CourseCover, { coverBackground, initials } from "../CourseCover";

describe("CourseCover", () => {
  it.each([
    ["Intro to Programming (Demo)", "IP"],
    ["Web Basics: HTML, CSS and JavaScript (Demo)", "WB"],
    ["algorithms", "A"],
    ["(Demo)", "C"],
  ])("%s -> %s", (title, expected) => expect(initials(title)).toBe(expected));

  it("gives a title the same background every time and different titles different ones", () => {
    expect(coverBackground("Algorithms")).toBe(coverBackground("Algorithms"));
    expect(new Set(["Intro to Programming", "Data Structures", "Web Basics", "Algorithms"].map(coverBackground)).size).toBeGreaterThan(1);
  });

  it("writes the initials on the cover", () => {
    render(<CourseCover title="Intro to Programming" />);
    expect(screen.getByTestId("course-cover")).toHaveTextContent("IP");
  });

  it("shows the course's own image instead when it has one", () => {
    const { container } = render(<CourseCover title="Algo" image="/cover.png" />);
    expect(container.querySelector("img")).toHaveAttribute("src", "/cover.png");
    expect(screen.queryByTestId("course-cover")).toBeNull();
  });
});
