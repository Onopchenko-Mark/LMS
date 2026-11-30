import moveItem from "../moveItem";

describe("moveItem", () => {
  const list = ["a", "b", "c"];

  it("swaps an item with its neighbour and leaves the input alone", () => {
    expect(moveItem(list, 1, -1)).toEqual(["b", "a", "c"]);
    expect(moveItem(list, 1, 1)).toEqual(["a", "c", "b"]);
    expect(list).toEqual(["a", "b", "c"]);
  });

  it("returns the list unchanged past either end", () => {
    expect(moveItem(list, 0, -1)).toBe(list);
    expect(moveItem(list, 2, 1)).toBe(list);
    expect(moveItem(list, -1, 1)).toBe(list);
  });
});
