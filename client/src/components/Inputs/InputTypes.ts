import {
  InputHTMLAttributes,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  MouseEvent,
} from "react";

type BaseProps = {
  label?: string;
  name: string;
  required?: boolean;
  extendedLabel?: string;
  description?: string;
};

export type TextInputProps = BaseProps & InputHTMLAttributes<HTMLInputElement>;

export type TextAreaProps = BaseProps &
  TextareaHTMLAttributes<HTMLTextAreaElement>;

export type SelectInputProps = BaseProps &
  SelectHTMLAttributes<HTMLSelectElement> & {
    options: { value: string; label: string }[];
  };

export type AdderInputProps = Omit<TextInputProps, "onClick"> & {
  handleAddObject: ((event: MouseEvent<HTMLButtonElement>) => void) | undefined;
  handleRemoveObject: (object: string) => void;
  objects: string[];
};
