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

  it("shows the empty message when there are no rows", () => {
    render(<Table columns={columns} rows={[]} rowKey={(r) => r.id} empty="No students yet" />);
    expect(screen.getByRole("cell")).toHaveTextContent("No students yet");
  });
});
