export const TITLE_TEMPLATE = "%s | CourseNest";

// A page title that also passes the template on: a plain string title would drop it for the
// segments below (Next.js resolves each title against its parent's template only)
export const titled = (name: string) => ({
  title: { absolute: TITLE_TEMPLATE.replace("%s", name), template: TITLE_TEMPLATE },
});

// The layout.tsx of a segment whose pages are client components, which cannot export metadata:
//   export { default } from "@/components/layouts/TitleLayout";
//   export const metadata = titled("Grades");
const TitleLayout = ({ children }: { children: React.ReactNode }) => children;

export default TitleLayout;
