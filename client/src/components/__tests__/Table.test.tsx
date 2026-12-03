import { render, screen } from "@testing-library/react";
import Table, { Column } from "../Table";

type Row = { id: string; name: string };
const columns: Column<Row>[] = [
  { header: "Name", cell: (row) => row.name },
  { header: "Id", cell: (row) => row.id },
];

describe("Table", () => {
  it("renders a header and one row per item", () => {
    render(<Table columns={columns} rows={[{ id: "1", name: "Ada" }, { id: "2", name: "Linus" }]} rowKey={(r) => r.id} />);
    expect(screen.getAllByRole("columnheader").map((th) => th.textContent)).toEqual(["Name", "Id"]);
    expect(screen.getAllByRole("row")).toHaveLength(3);
    expect(screen.getByText("Linus")).toBeInTheDocument();
  });

  it("puts a column's sub line under its header", () => {
    const withSub: Column<Row>[] = [{ header: "Quiz 1", sub: "10%, not released", cell: (row) => row.name }];
    render(<Table columns={withSub} rows={[{ id: "1", name: "Ada" }]} rowKey={(r) => r.id} />);
    expect(screen.getByRole("columnheader")).toHaveTextContent("Quiz 110%, not released");
    expect(screen.getByText("10%, not released")).toBeInTheDocument();
  });

  it("shows the empty message and its hint instead of a table when there are no rows", () => {
    render(<Table columns={columns} rows={[]} rowKey={(r) => r.id} empty="No students yet" emptyHint="Add one by email" />);
    expect(screen.getByText("No students yet")).toBeInTheDocument();
    expect(screen.getByText("Add one by email")).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });
});
