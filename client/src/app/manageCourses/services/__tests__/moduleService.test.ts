import api from "@/utils/axiosInstance";
import Activity from "@/schema/activity.types";
import { deleteActivityFromModule } from "../moduleService";

jest.mock("@/utils/axiosInstance", () => ({ __esModule: true, default: { delete: jest.fn() } }));

const cid = "c".repeat(24);
const activity = (type: Activity["type"], id: string) => ({ type, content: { _id: id } }) as Activity;

describe("deleteActivityFromModule", () => {
  it("deletes an assignment through the assignments API and quizzes and exercises under the course", async () => {
    await deleteActivityFromModule(cid, activity("Assignment", "a1"));
    await deleteActivityFromModule(cid, activity("Quiz", "q1"));
    await deleteActivityFromModule(cid, activity("Exercise", "e1"));
    expect((api.delete as jest.Mock).mock.calls).toEqual([
      [`/assignments/${cid}/a1`],
      [`/courses/${cid}/quizzes/q1`],
      [`/courses/${cid}/exercises/e1`],
    ]);
  });

  it("passes a failed request on to the caller", async () => {
    (api.delete as jest.Mock).mockRejectedValueOnce(new Error("404"));
    await expect(deleteActivityFromModule(cid, activity("Assignment", "a1"))).rejects.toThrow("404");
  });
});
