export type Column<T> = {
  header: string;
  cell: (row: T) => React.ReactNode;
  className?: string; // added to the column's header and cells, e.g. to make it sticky
};

type TableProps<T> = {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  empty?: string;
};

// A plain data table: one header row, one row per item, and a message when there are none.
// A table wider than its container scrolls inside it, not the page.
const Table = <T,>({ columns, rows, rowKey, empty = "Nothing here yet" }: TableProps<T>) => (
  <div className="w-full overflow-x-auto">
    <table className="w-full text-left">
      <thead>
        <tr className="border-b-2 border-white/50">
          {columns.map((column) => (
            <th key={column.header} className={`label-bold text-lms-black-400 px-4 py-2 ${column.className ?? ""}`}>
              {column.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <tr>
            <td colSpan={columns.length} className="label text-lms-black-200 px-4 py-6 text-center">
              {empty}
            </td>
          </tr>
        ) : (
          rows.map((row) => (
            <tr key={rowKey(row)} className="border-b border-white/25 last:border-0">
              {columns.map((column) => (
                <td key={column.header} className={`label text-lms-black-300 px-4 py-2 ${column.className ?? ""}`}>
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))
        )}
      </tbody>
    </table>
  </div>
);

export default Table;
