import {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  MouseEvent,
  MouseEventHandler,
} from "react";

type InputProps = {
  label: string;
  name: string;
  required?: boolean;
  extendedLabel?: string;
  description?: string;
};

export type TextInputProps = InputProps & InputHTMLAttributes<HTMLInputElement>;
export type TextAreaProps = InputProps &
  TextareaHTMLAttributes<HTMLTextAreaElement>;
export type SelectInputProps = InputProps &
  SelectHTMLAttributes<HTMLSelectElement> & {
    options: { value: string; label: string }[];
  };
export type AdderInputProps = Omit<TextInputProps, "onClick"> & {
  handleAddObject: ((event: MouseEvent<HTMLButtonElement>) => void) | undefined;
  handleRemoveObject: (object: string) => void;
  objects: string[];
};
