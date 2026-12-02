import { render, screen } from "@testing-library/react";
import CreateCourseCard from "../CreateCourseCard";

const course = { title: "T", description: "d", image: "", prerequisites: [], visibility: "Public" as const };

describe("CreateCourseCard", () => {
  it.each([
    ["", "Free"],
    ["0", "Free"],
    ["0.5", "$0.5"],
    ["0.99", "$0.99"],
    ["12", "$12"],
  ])("price %p shows %p", (price, shown) => {
    render(<CreateCourseCard course={{ ...course, price }} />);
    expect(screen.getByText(shown)).toBeInTheDocument();
  });

  it("is sticky only from lg", () => {
    render(<CreateCourseCard course={{ ...course, price: "" }} />);
    const classes = screen.getByText("Enrol Now").closest(".rounded-xl")!.className.split(" ");
    expect(classes).toContain("lg:sticky");
    expect(classes).not.toContain("sticky");
  });
});
