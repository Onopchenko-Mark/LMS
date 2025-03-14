type ErrorScreenProps = {
  text?: string;
};

const ErrorScreen: React.FC<ErrorScreenProps> = ({ text }) => {
  return (
    <div className="w-full h-screen flex items-center justify-center flex-col gap-4">
      <h3 className="text-lms-purple-500">{text || "An error occurred"}</h3>
      <p className="label">Please try again later</p>
    </div>
  );
};

export default ErrorScreen;
