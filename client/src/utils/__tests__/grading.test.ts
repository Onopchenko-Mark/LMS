import type Grade from "@/schema/grade.types";
import type { User } from "@/schema/user.types";
import { isGraded, markError, submissionRows, submitted } from "../grading";

const user = (id: string) => ({ _id: id, username: id, email: `${id}@x.com` }) as User;
const grade = (fields: Partial<Grade>) =>
  ({ mark: -1, submissionFiles: [], submissionComments: "", ...fields }) as Grade;

describe("submissionRows", () => {
  it("gives every enrolled student a row, with or without a submission, ignoring former students", () => {
    const mine = grade({ _id: "g1", student: { _id: "a", username: "a", email: "a@x.com" } });
    const plain = grade({ _id: "g2", student: "b" });
    const rows = submissionRows([user("a"), user("b"), user("c")], [plain, mine, grade({ student: "gone" })]);
    expect(rows.map((r) => [r.student._id, r.submission?._id ?? null])).toEqual([["a", "g1"], ["b", "g2"], ["c", null]]);
  });
});

describe("submitted / isGraded", () => {
  it("treats a submission staff created by grading as missing", () => {
    expect(submitted(null)).toBeNull();
    expect(submitted(grade({ mark: 0 }))).toBeNull();
    const withComment = grade({ submissionComments: "hi" });
    expect(submitted(withComment)).toBe(withComment);
    expect(submitted(grade({ submissionFiles: [{ _id: "f" } as Grade["submissionFiles"][0]] }))).not.toBeNull();
  });
  it.each([[null, false], [grade({}), false], [grade({ mark: 0 }), true], [grade({ mark: 7.5 }), true]])(
    "%p -> %p",
    (submission, graded) => expect(isGraded(submission)).toBe(graded),
  );
});

describe("markError", () => {
  it.each(["", " ", "0", "7.5", "10"])("%p is accepted", (value) => expect(markError(value, 10)).toBeNull());
  it.each(["-1", "10.01", "abc", "1e9"])("%p is rejected", (value) => expect(markError(value, 10)).toBe("Enter a mark from 0 to 10."));
});
