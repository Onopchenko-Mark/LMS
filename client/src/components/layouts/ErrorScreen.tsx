import EmptyState from "@/components/EmptyState";
import LinkButton from "@/components/Buttons/LinkButton";

type ErrorScreenProps = {
  text?: string;
};

// A page that could not load: what failed, what to try, and a way out.
const ErrorScreen: React.FC<ErrorScreenProps> = ({ text }) => {
  return (
    <div className="w-full min-h-page p-page flex items-center justify-center">
      <EmptyState
        art="nest"
        className="max-w-2xl"
        title={text || "This page did not load"}
        text="Reload the page to try again. If that does not help, it may have been removed, or you may no longer have access to it."
      >
        <LinkButton text="Back to dashboard" href="/dashboard" />
      </EmptyState>
    </div>
  );
};

export default ErrorScreen;
