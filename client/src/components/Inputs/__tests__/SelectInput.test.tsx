import { render, screen } from "@testing-library/react";
import Input from "../Input";

const mockOptions = [
  { value: "test1", label: "test1" },
  { value: "test2", label: "test2" },
  { value: "test3", label: "test3" },
];

describe("Select Input", () => {
  describe("Render", () => {
    it("should render an select input with options 'mockOptions'", () => {
      render(
        <Input
          type="select"
          label="TestInput"
          name="test"
          options={mockOptions}
        />
      );

      const select = screen.getByRole("combobox");
      expect(select).toBeInTheDocument();
      expect(select).toHaveAttribute("name", "test");
      const options = screen.getAllByRole("option");
      expect(options).toHaveLength(3);
      expect(options[0]).toHaveTextContent("test1");
      expect(options[1]).toHaveTextContent("test2");
      expect(options[2]).toHaveTextContent("test3");
    });
  });

  describe("Functionality", () => {});
});
