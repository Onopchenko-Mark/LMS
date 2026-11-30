import AdderInput from "./AdderInput";
import InputWrapper from "./InputWrapper";
import PasswordInput from "./PasswordInput";
import SelectInput from "./SelectInput";
import TextArea from "./TextArea";
import TextInput from "./TextInput";
import {
  TextAreaProps,
  TextInputProps,
  SelectInputProps,
  AdderInputProps,
} from "./InputTypes";

type InputProps =
  | (TextInputProps & { type: "text" | "number" | "password" | "date" | "datetime-local" })
  | (TextAreaProps & { type: "textarea" })
  | (SelectInputProps & { type: "select" })
  | (AdderInputProps & { type: "adder" });

const InputComponents = {
  text: TextInput,
  number: TextInput,
  date: TextInput,
  "datetime-local": TextInput,
  password: PasswordInput,
  textarea: TextArea,
  select: SelectInput,
  adder: AdderInput,
};

const Input: React.FC<InputProps> = ({
  extendedLabel,
  description,
  ...props
}) => {
  const { label, type, name, required } = props;
  const InputComponent = InputComponents[type] as React.FC<typeof props>;

  return (
    <InputWrapper
      label={label}
      name={name}
      description={description}
      required={required}
      extendedLabel={extendedLabel}
    >
      <InputComponent {...props} />
    </InputWrapper>
  );
};

export default Input;
