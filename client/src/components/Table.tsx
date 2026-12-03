import EmptyState from "@/components/EmptyState";

export type Column<T> = {
  header: string;
  sub?: string; // a smaller second line under the header
  key?: string; // when two headers can read the same (default: the header)
  cell: (row: T) => React.ReactNode;
  className?: string; // added to the column's header and cells, e.g. to make it sticky
};

type TableProps<T> = {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  empty?: string;
  emptyHint?: string; // a second line under the empty message: what will fill the table, or how to
};

// A plain data table: one header row and one row per item. With no rows it is an empty state
// instead of a header over nothing. A table wider than its container scrolls inside it, not the page,
// with a shadow on the right edge while columns are hidden there.
const Table = <T,>({ columns, rows, rowKey, empty = "Nothing here yet", emptyHint }: TableProps<T>) => {
  if (!rows.length) return <EmptyState compact title={empty} text={emptyHint} />;
  return (
    <div className="scroll-cue w-full overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b-2 border-white/50">
            {columns.map((column) => (
              <th key={column.key ?? column.header} className={`label-bold text-lms-black-400 px-4 py-2 align-bottom ${column.className ?? ""}`}>
                {column.header}
                {column.sub && <span className="block label-sm font-normal">{column.sub}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)} className="border-b border-white/25 last:border-0">
              {columns.map((column) => (
                <td key={column.key ?? column.header} className={`label text-lms-black-300 px-4 py-2 ${column.className ?? ""}`}>
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Table;
