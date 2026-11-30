import { redirect } from "next/navigation";

// The course layout has the title and nav; a course opens on its modules.
const CourseStudentViewPage = async ({ params }: { params: Promise<{ id: string }> }) =>
  redirect(`/currentCourses/${(await params).id}/modules`);

export default CourseStudentViewPage;
