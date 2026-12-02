import Button from "@/components/Buttons/Button";
import EmptyState from "@/components/EmptyState";

type LoadErrorProps = {
  text: string;
  onRetry: () => void;
  compact?: boolean; // a slot inside a section, like EmptyState's
  className?: string;
};

// Shown instead of data when a request failed, so a failure never reads as an empty result.
const LoadError = ({ text, onRetry, compact = false, className = "" }: LoadErrorProps) => (
  <div role="alert" className={`w-full ${className}`}>
    <EmptyState compact={compact} title={text} text="Check your connection and try again.">
      <Button text="Try again" appearance="hollow" onClick={onRetry} />
    </EmptyState>
  </div>
);

export default LoadError;
