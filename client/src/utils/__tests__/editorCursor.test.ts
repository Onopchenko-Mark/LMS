import cursorPosition from "../editorCursor";

describe("cursorPosition", () => {
  const bounds = { top: 50, left: 100 };
  const layer = { top: 100, left: 10 };

  it("adds the container's offset inside the layer", () => {
    expect(cursorPosition(bounds, { top: 142, left: 10 }, layer)).toEqual({ top: 92, left: 99 });
  });

  it("follows a taller wrapped toolbar", () => {
    expect(cursorPosition(bounds, { top: 192, left: 10 }, layer).top).toBe(142);
  });

  it("shifts horizontally when the container is offset", () => {
    expect(cursorPosition(bounds, { top: 142, left: 40 }, layer).left).toBe(129);
  });

  it("adds no constant when the container starts at the layer's top", () => {
    expect(cursorPosition(bounds, { top: 100, left: 10 }, layer).top).toBe(bounds.top);
  });
});
