import { canOpenManageTab, documentBackUrl, isStaff, manageRedirect } from "../courseRole";

describe("isStaff", () => {
  it("is true for the instructor and TAs only", () => {
    expect([undefined, null, "student", "ta", "instructor"].map((role) => isStaff(role as never))).toEqual([
      false, false, false, true, true,
    ]);
  });
});

describe("canOpenManageTab", () => {
  it("lets the instructor open every tab and a TA only grading, announcements and content", () => {
    const tabs = ["details", "modules", "announcements", "assignments", "grades", "members", "exercises", "quizzes", "notes", undefined];
    expect(tabs.map((tab) => canOpenManageTab("instructor", tab))).toEqual(tabs.map(() => true));
    expect(tabs.map((tab) => canOpenManageTab("ta", tab))).toEqual([false, true, true, true, true, false, true, true, true, false]);
    expect(canOpenManageTab("student", "modules")).toBe(false);
  });
});

describe("manageRedirect", () => {
  it("keeps staff on the tabs they may open and sends everyone else away", () => {
    expect(manageRedirect("c1", "instructor", "members")).toBeNull();
    expect(manageRedirect("c1", "ta", "grades")).toBeNull();
    expect(manageRedirect("c1", "ta", "members")).toBe("/manageCourses/c1/assignments");
    expect(manageRedirect("c1", "student", "modules")).toBe("/currentCourses/c1");
    expect(manageRedirect("c1", null, "modules")).toBe("/manageCourses");
    expect(manageRedirect("c1", undefined)).toBe("/manageCourses");
  });
});

describe("documentBackUrl", () => {
  it("sends a note to the Notes tab and the course document to the course, staff to the manage side", () => {
    expect(documentBackUrl("c1", "note", "student")).toBe("/currentCourses/c1/notes");
    expect(documentBackUrl("c1", "course", "student")).toBe("/currentCourses/c1/modules");
    expect(documentBackUrl("c1", "note", "ta")).toBe("/manageCourses/c1/notes");
    expect(documentBackUrl("c1", "course", "instructor")).toBe("/manageCourses/c1/modules");
  });
});
