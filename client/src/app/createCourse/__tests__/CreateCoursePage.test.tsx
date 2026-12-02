import { fireEvent, render, screen } from "@testing-library/react";
import CreateCoursePage from "../page";
import api from "@/utils/axiosInstance";

jest.mock("next/navigation", () => ({ useRouter: () => ({ replace: jest.fn() }) }));
jest.mock("@/context/AuthContext", () => ({ useAuth: () => ({ user: { _id: "u1" }, loading: false }) }));
jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { post: jest.fn() } }));

const input = () => screen.getByPlaceholderText("Prerequisite Name") as HTMLInputElement;
const add = (...texts: string[]) => {
  for (const text of texts) {
    fireEvent.change(input(), { target: { value: text } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
  }
};
const chips = () => screen.queryAllByTestId("adder-object").map((chip) => chip.textContent);

describe("CreateCoursePage prerequisites", () => {
  beforeEach(() => render(<CreateCoursePage />));

  it("trims, skips blanks and duplicates, and clears the input after adding", () => {
    add("React");
    expect(input().value).toBe("");
    add("React", " React ", "   ", " Vue ");
    expect(chips()).toEqual(["React", "Vue"]);
  });

  it("accepts names that are array keys", () => {
    add("length", "map", "Python", "0", "1", "constructor");
    expect(chips()).toEqual(["length", "map", "Python", "0", "1", "constructor"]);
  });

  it("stops at 10 prerequisites and limits each to 30 characters", () => {
    add(...Array.from({ length: 12 }, (_, i) => `p${i}`));
    expect(chips()).toHaveLength(10);
    expect(input().maxLength).toBe(30);
  });

  it("submits deduplicated prerequisites", () => {
    add("React", "React");
    fireEvent.change(screen.getByPlaceholderText("Course Title"), { target: { value: "T" } });
    fireEvent.click(screen.getByRole("button", { name: "Next: Create Material" }));
    expect(api.post).toHaveBeenCalledWith("/courses/", expect.objectContaining({ prerequisites: ["React"] }));
  });
});
