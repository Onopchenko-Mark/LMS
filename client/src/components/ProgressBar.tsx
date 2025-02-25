type ProgressBarProps = {
  percentage: number;
  className?: string;
};

const ProgressBar = ({ percentage, className }: ProgressBarProps) => {
  return (
    <div
      className={`w-full h-1 bg-[#8C92A7]/30 rounded-full overflow-hidden ${className}`}
    >
      <div
        className="h-full bg-lms-purple-500 transition-all ease-in-out duration-300"
        style={{ width: `${Math.min(percentage, 100)}%` }}
      />
    </div>
  );
};

export default ProgressBar;
