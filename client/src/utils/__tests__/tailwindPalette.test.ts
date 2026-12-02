/** @jest-environment node */
import postcss from "postcss";
import tailwind from "tailwindcss";
import config from "../../../tailwind.config";

// Runs the real Tailwind config over the given classes.
const css = async (classes: string) =>
  (
    await postcss([
      tailwind({ ...config, content: [{ raw: classes, extension: "html" }], corePlugins: { preflight: false } }),
    ]).process("@tailwind utilities;", { from: undefined })
  ).css;

describe("lms palette in Tailwind", () => {
  it("emits opacity-modified lms colors", async () => {
    const out = await css("border-lms-black-100/25 hover:bg-lms-black-100/15 ring-lms-black-100/30");
    expect(out).toMatch(/\.border-lms-black-100\\\/25 \{[^}]*rgb\(var\(--black-100-rgb\) \/ 0\.25\)/);
    expect(out).toMatch(/\.hover\\:bg-lms-black-100\\\/15:hover \{[^}]*rgb\(var\(--black-100-rgb\) \/ 0\.15\)/);
    expect(out).toMatch(/\.ring-lms-black-100\\\/30 \{[^}]*rgb\(var\(--black-100-rgb\) \/ 0\.3\)/);
  });

  it.each(["white", "purple-500", "purple-600", "black-100", "black-200", "black-300", "black-400", "black-500", "black-600"])(
    "lms-%s supports a modifier",
    async (name) => {
      const out = await css(`bg-lms-${name}/50`);
      expect(out).toContain(`background-color: rgb(var(--${name}-rgb) / 0.5)`);
    }
  );

  it("unmodified lms colors still resolve", async () => {
    expect(await css("text-lms-black-600")).toMatch(/color: rgb\(var\(--black-600-rgb\)/);
  });
});
