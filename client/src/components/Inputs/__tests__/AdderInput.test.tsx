import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import Input from "../Input";

describe("Adder Input", () => {
  describe("Render", () => {
    it("should render an adder input with objects", () => {
      const objects = ["test1", "test2", "test3"];
      render(
        <Input
          type="adder"
          label="TestInput"
          name="test"
          handleAddObject={() => {}}
          handleRemoveObject={() => {}}
          objects={objects}
        />
      );

      const objs = screen.getAllByTestId("adder-object");
      expect(objs).toHaveLength(3);
      expect(objs[0]).toHaveTextContent("test1");
      expect(objs[1]).toHaveTextContent("test2");
      expect(objs[2]).toHaveTextContent("test3");
    });
  });

  describe("Functionality", () => {
    it("should add an object when the add button is clicked", async () => {
      const TestWrapper = () => {
        const [objects, setObjects] = useState(["test1", "test2", "test3"]);

        return (
          <Input
            type="adder"
            label="TestInput"
            name="test"
            handleAddObject={() => setObjects((prev) => [...prev, "test4"])}
            handleRemoveObject={() => {}}
            objects={objects}
          />
        );
      };

      render(<TestWrapper />);

      await userEvent.click(screen.getByText("Add"));

      const objs = screen.getAllByTestId("adder-object");
      expect(objs).toHaveLength(4);
      expect(objs[3]).toHaveTextContent("test4");
    });

    it("should remove an object when the x button is clicked on it", async () => {
      const TestWrapper = () => {
        const [objects, setObjects] = useState(["test1", "test2", "test3"]);

        return (
          <Input
            type="adder"
            label="TestInput"
            name="test"
            handleAddObject={() => {}}
            handleRemoveObject={(object: string) =>
              setObjects((prev) => prev.filter((obj) => obj !== object))
            }
            objects={objects}
          />
        );
      };

      render(<TestWrapper />);

      const deleteBtns = screen.getAllByTestId("remove-object-button");
      await userEvent.click(deleteBtns[1]);

      const objs = screen.getAllByTestId("adder-object");
      expect(objs).toHaveLength(2);
      expect(objs).not.toContain("test2");
    });
  });
});
