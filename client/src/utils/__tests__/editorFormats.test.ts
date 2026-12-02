import { EDITOR_FORMATS } from "../editorFormats";

describe("EDITOR_FORMATS", () => {
  it("leaves out the iframe video embed and formula", () => {
    expect(EDITOR_FORMATS).not.toContain("video");
    expect(EDITOR_FORMATS).not.toContain("formula");
  });

  it("keeps every format the toolbar offers, plus indent for Tab in lists", () => {
    const toolbar = ["header", "font", "list", "bold", "italic", "underline", "color", "background", "script", "align", "link", "image", "blockquote"];
    expect(EDITOR_FORMATS).toEqual(expect.arrayContaining([...toolbar, "indent"]));
  });
});
