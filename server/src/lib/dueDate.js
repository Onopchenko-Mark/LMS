// A date-only due date ("YYYY-MM-DD") ends at the end of that day anywhere on earth (23:59:59.999
// in UTC-12), so nobody is late before their local midnight. "" or null: no due date.
export const toDueDate = (value) =>
  value ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T23:59:59.999-12:00` : value) : null;
