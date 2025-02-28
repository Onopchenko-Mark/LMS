"use client";
import { FC, useState } from "react";
import { AdderInputProps, TextInputProps } from "./types";
import InputWrapper from "./InputWrapper";
import Button from "../Buttons/Button";
import { X } from "lucide-react";

const AdderInput: FC<AdderInputProps> = ({
  name,
  required,
  label,
  extendedLabel,
  description,
  handleAddObject,
  handleRemoveObject,
  objects,
  className,
  ...props
}) => {
  const [object, setObject] = useState<string>("");

  return (
    <InputWrapper
      label={label}
      name={name}
      required={required}
      extendedLabel={extendedLabel}
      description={description}
    >
      <div
        className={`h-fit pl-4 pr-1 py-1 bg-white rounded-lg shadow-medium border-2 border-white/50 items-center justify-between gap-4 inline-flex ${className}`}
      >
        <input
          className="label-reg text-lms-black-600 py-3 outline-none border-none bg-transparent w-full focus:outline-none focus:border-none focus:bg-transparent"
          {...props}
        />
        <Button text="Add" appearanceType="normal" onClick={handleAddObject} />
      </div>
      <div className="bg-white/10 outline-white/50 outline-2 p-2 w-full shadow-medium rounded-lg flex flex-wrap gap-4 aspect-[16/7] overflow-y-scroll no-scrollbar relative before:content-[''] before:absolute before:inset-0 before:shadow-[inner_0px_0px_32px_rgba(255,255,255,0.25)]">
        {objects.map((object, index) => (
          <div
            key={index}
            className="bg-white/60 outline outline-white/50 rounded-md backdrop-blur-sm shadow-medium py-2 px-3 flex items-center gap-2 h-fit relative before:absolute before:inset-0 before:shadow-[inner_0px_0px_8px_rgba(255,255,255,0.9)] before:content-[''] before:pointer-events-none"
          >
            <div className="label-bold text-lms-black-200">{object}</div>
            <div className="cursor-pointer">
              <X
                color="#606c97"
                size={20}
                onClick={() => handleRemoveObject(object)}
              />
            </div>
          </div>
        ))}
      </div>
    </InputWrapper>
  );
};

export default AdderInput;
