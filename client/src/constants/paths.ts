// The pages that work signed out (and the sitemap lists).
export const PUBLIC_PATHS = ["/", "/login", "/signup", "/privacy"];

// The sections that need a session: a signed-out visitor is sent to log in, and crawlers are kept
// out. Any other URL is unknown and shows the 404 page to everyone.
export const PRIVATE_SECTIONS = ["/dashboard", "/currentCourses", "/manageCourses", "/createCourse", "/exploreCourses", "/textEditor"];

export const isPrivatePath = (path: string) => PRIVATE_SECTIONS.some((p) => path === p || path.startsWith(`${p}/`));
