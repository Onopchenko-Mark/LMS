// Works with raw ids and populated refs alike.
const isUser = (ref, userId) => String(ref?._id ?? ref) === String(userId);

// The caller's role in a course: "instructor" | "ta" | "student" | null. Shared by HTTP and sockets.
export function getCourseRole(course, userId) {
  if (!course || !userId) return null;
  if (isUser(course.instructor, userId)) return "instructor";
  if (course.tas?.some((t) => isUser(t, userId))) return "ta";
  if (course.students?.some((s) => isUser(s, userId))) return "student";
  return null;
}
