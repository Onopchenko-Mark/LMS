import { Loader } from "lucide-react";

type LoadingSpinnerProps = {
  text: string;
  className?: string;
};

const LoadingSpinner = ({ text, className }: LoadingSpinnerProps) => {
  return (
    <div
      className={
        className
          ? className
          : "w-full h-screen flex items-center justify-center flex-col gap-4"
      }
    >
      <Loader className="animate-spin" size="3em" />
      <p className="label">{text}</p>
    </div>
  );
};

export default LoadingSpinner;
