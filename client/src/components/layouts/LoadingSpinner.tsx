import { Loader } from "lucide-react";

type LoadingSpinnerProps = {
  text: string;
};

const LoadingSpinner = ({ text }: LoadingSpinnerProps) => {
  return (
    <div className="w-full h-screen flex items-center justify-center flex-col gap-4">
      <Loader className="animate-spin" size="3em" />
      <p className="label">{text}</p>
    </div>
  );
};

export default LoadingSpinner;
