import { render, screen } from "@testing-library/react";
import CardPrerequisites from "../CardPrerequisites";

const alts = () => screen.queryAllByRole("img").map((img) => img.getAttribute("alt"));

describe("CardPrerequisites", () => {
  const realFetch = global.fetch;
  afterEach(() => (global.fetch = realFetch));

  it("sends no request for any number of prerequisites", () => {
    const fetchMock = jest.fn();
    global.fetch = fetchMock as unknown as typeof fetch;
    render(<CardPrerequisites prerequisites={Array(5000).fill("a")} />);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(alts()).toEqual([]);
  });

  it("shows at most 3 known logos in order, case-insensitive and deduped", () => {
    render(<CardPrerequisites prerequisites={["Rust", " Python ", "javascript", "python", "TypeScript", "Java"]} />);
    expect(alts()).toEqual(["python", "javascript", "typescript"]);
    expect(screen.getAllByRole("img")[0].getAttribute("src")).toBe("/images/logos/python.svg");
  });

  it("shows nothing for unknown or path-like names", () => {
    render(<CardPrerequisites prerequisites={["Rust", "C++", "../../etc/passwd"]} />);
    expect(alts()).toEqual([]);
  });
});
