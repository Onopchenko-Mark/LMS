type Point = { top: number; left: number };

// Where to draw a 2px caret in the cursors layer for `bounds` from quill.getBounds(), which are
// relative to quill.container. `container` and `layer` are the getBoundingClientRect() of
// quill.container and the cursors layer; their difference is the toolbar above the container.
const cursorPosition = (bounds: Point, container: Point, layer: Point): Point => ({
  top: bounds.top + container.top - layer.top,
  left: bounds.left + container.left - layer.left - 1,
});

export default cursorPosition;
