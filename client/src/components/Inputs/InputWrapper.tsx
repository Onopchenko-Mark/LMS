// Wraps form input components with a standardized label
type InputWrapperProps = {
  label?: string;
  name: string | undefined;
  required?: boolean;
  extendedLabel?: string;
  description?: string;
  children: React.ReactNode;
};

const InputWrapper = ({
  label,
  required,
  extendedLabel,
  name,
  description,
  children,
}: InputWrapperProps) => {
  return (
    <div
      className={`h-fit w-full flex-col justify-start items-start gap-1 inline-flex`}
    >
      <div className="h-fit w-full flex flex-col gap-0 items-start">
        {label && (
          <label
            htmlFor={name}
            className="label-sm text-lms-black-600 font-semibold"
          >
            {label}
            {required && (
              <span className="label-sm text-lms-purple-500 font-semibold">
                *
              </span>
            )}
            {extendedLabel && (
              <span className="px-2 label-sm">({extendedLabel})</span>
            )}
          </label>
        )}

        {description && <div className="label-sm">{description}</div>}
      </div>
      {children}
    </div>
  );
};

export default InputWrapper;
