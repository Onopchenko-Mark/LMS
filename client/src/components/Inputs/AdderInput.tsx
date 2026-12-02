"use client";
import { FC } from "react";
import { AdderInputProps } from "./InputTypes";
import Button from "../Buttons/Button";
import { X } from "lucide-react";

const AdderInput: FC<AdderInputProps> = ({
  handleAddObject,
  handleRemoveObject,
  objects,
  className,
  ...props
}) => {
  return (
    <>
      <div
        className={`h-fit pl-4 pr-1 py-1 bg-white rounded-lg shadow-medium border-2 border-white/50 items-center justify-between gap-4 inline-flex focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-lms-purple-500 ${className}`}
      >
        <input
          className="label text-lms-black-600 py-3 outline-none border-none bg-transparent w-full focus:outline-none focus:border-none focus:bg-transparent"
          {...props}
        />
        <Button text="Add" appearance="normal" onClick={handleAddObject} />
      </div>
      <div className="bg-white/10 outline-white/50 outline-2 p-2 w-full shadow-medium rounded-lg flex flex-wrap gap-4 aspect-[16/7] overflow-y-scroll no-scrollbar relative inner-shadow-md">
        {objects.map((object, index) => (
          <div
            key={index}
            data-testid="adder-object"
            className="bg-white/60 outline outline-white/50 rounded-md backdrop-blur-sm shadow-medium py-2 px-3 flex items-center gap-2 h-fit relative inner-shadow-sm"
          >
            <div className="label-bold text-lms-black-200">{object}</div>
            <div className="cursor-pointer">
              <X
                data-testid="remove-object-button"
                color="#606c97"
                size={20}
                onClick={() => handleRemoveObject(object)}
              />
            </div>
          </div>
        ))}
      </div>
    </>
  );
};

export default AdderInput;
