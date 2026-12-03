import fs from "fs";
import path from "path";

// jsdom does no layout or painting, so these guard the stylesheet values that the editor relies on.
const css = fs.readFileSync(path.join(__dirname, "../[id]/TextEditorStyling.css"), "utf8");
const [screen, print] = css.split("@media print");
const block = (selector: string, text = screen) =>
  text.match(new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\{([^}]*)\\}`))?.[2] ?? "";
const zIndex = (selector: string) => Number(block(selector).match(/z-index:\s*(-?\d+)/)?.[1]);

describe("TextEditorStyling.css", () => {
  it("keeps the sticky toolbar above the cursor layer and below app modals", () => {
    const toolbar = ".container .ql-toolbar.ql-snow";
    expect(block(toolbar)).toMatch(/position: sticky/);
    expect(zIndex(toolbar)).toBeGreaterThan(zIndex(".cursors-layer"));
    expect(zIndex(toolbar)).toBeLessThan(60);
  });

  it("leaves .ql-container positioned for Quill's tooltip and the editor full width", () => {
    expect(block(".ql-container")).not.toMatch(/position/);
    expect(block(".editor")).toMatch(/width: 100%/);
  });

  it("hides the cursor layer in print but never the document", () => {
    expect(print).toMatch(/(^|,)\s*\.cursors-layer\s*(,|\{)/m);
    expect(print).not.toMatch(/\.editor/);
  });
});
