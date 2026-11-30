// A copy of `list` with the item at `from` swapped one place up (step -1) or down (step 1);
// `list` itself when that would leave the list.
const moveItem = <T>(list: T[], from: number, step: -1 | 1): T[] => {
  const to = from + step;
  if (from < 0 || to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
};

export default moveItem;
