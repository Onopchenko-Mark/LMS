import EmptyState from "@/components/EmptyState";
import LinkButton from "@/components/Buttons/LinkButton";

export const metadata = { title: "Page not found" };

// Any URL no route matches. The home page sends a signed-in visitor on to the dashboard.
export default function NotFound() {
  return (
    <main className="w-full min-h-page p-page flex items-center justify-center">
      <EmptyState
        art="nest"
        className="max-w-2xl"
        title="Page not found"
        text="There is nothing at this address. The link may be mistyped, or the page may have moved."
      >
        <LinkButton text="Back to CourseNest" href="/" />
      </EmptyState>
    </main>
  );
}
