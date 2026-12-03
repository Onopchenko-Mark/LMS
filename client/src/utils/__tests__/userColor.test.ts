import userColor, { USER_COLORS } from "../userColor";

// WCAG 2.x relative luminance and contrast ratio
const lum = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe("userColor", () => {
  it("every collaborator color is readable on white", () => {
    USER_COLORS.forEach((c) => expect(contrast(c, "#ffffff")).toBeGreaterThanOrEqual(4.5));
  });

  it("colors are distinct and differ from the own caret", () => {
    expect(new Set(USER_COLORS).size).toBe(USER_COLORS.length);
    expect(USER_COLORS).not.toContain("#800080");
  });

  it("gives the same username the same palette color", () => {
    expect(userColor("victor")).toBe(userColor("victor"));
    ["victor", "heidi", "erin", "alice", ""].forEach((n) => expect(USER_COLORS).toContain(userColor(n)));
    expect(userColor("alice")).toBe(USER_COLORS[0]);
    expect(userColor("victor")).toBe(USER_COLORS[3]);
  });
});
