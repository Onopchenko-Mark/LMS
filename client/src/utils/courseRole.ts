import type { CourseRole } from "@/schema/course.types";

export const isStaff = (role?: CourseRole) => role === "instructor" || role === "ta";

// The manage pages a TA may open: Modules read-only, exercises with their hidden tests, and
// the pages for grading (quiz results among them), and announcements. The instructor
// opens every page.
const TA_TABS = ["modules", "announcements", "assignments", "grades", "exercises", "quizzes"];
export const canOpenManageTab = (role?: CourseRole, tab = "") =>
  role === "instructor" || (role === "ta" && TA_TABS.includes(tab));

// Where /manageCourses/:id/:tab sends a caller who may not open it (null: they may stay).
export const manageRedirect = (courseId: string, role?: CourseRole, tab?: string) => {
  if (canOpenManageTab(role, tab)) return null;
  if (role === "ta") return `/manageCourses/${courseId}/assignments`;
  return role === "student" ? `/currentCourses/${courseId}` : "/manageCourses";
};

// The course document's back link: the course, on the manage side for staff.
export const documentBackUrl = (courseId: string, role?: CourseRole) =>
  `/${isStaff(role) ? "manageCourses" : "currentCourses"}/${courseId}/modules`;
