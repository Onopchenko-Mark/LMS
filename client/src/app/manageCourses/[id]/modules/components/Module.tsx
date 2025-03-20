"use client";
import { Module as ModuleType } from "@/schema/module.types";
import { ChevronDown, ChevronUp } from "lucide-react";
import Material from "../components/Material";
import { useState } from "react";
import AddMaterialButton from "./AddMaterialButton";

type ModuleProps = {
  index: number;
  module: ModuleType;
};

const Module: React.FC<ModuleProps> = ({ index, module }) => {
  const { title, description, materials } = module;

  const [chevronDown, setChevronDown] = useState<boolean>(true);

  const toggleChevron = () => {
    setChevronDown(!chevronDown);
  };

  return (
    <div className="flex flex-col h-fit w-full gap-0 relative">
      {/* TOP SECTION */}
      <div className="w-full h-fit flex justify-between px-8 py-4 rounded-t-lg bg-white/10 outline outline-2 outline-white/50 shadow-medium inner-shadow-md">
        {/* TITLE */}
        <div className="flex gap-4 w-full justify-start items-center">
          <h3>{index}</h3>
          <h3>{title}</h3>
        </div>

        {
          /* TOGGLE */
          chevronDown ? (
            <ChevronDown
              color="var(--black-200)"
              size={28}
              onClick={toggleChevron}
            />
          ) : (
            <ChevronUp
              color="var(--black-200)"
              size={28}
              onClick={toggleChevron}
            />
          )
        }
      </div>

      {
        /* INFO SECTION */
        chevronDown ? (
          <div className="w-full flex flex-col gap-4 px-8 py-4  bg-white/10 outline outline-2 outline-white/25 rounded-b-lg">
            <div className="label-sm w-full">{description}</div>
            {/* MATERIALS ARRAY */}
            <div className="flex flex-col gap-4 w-full">
              {materials.map((material, index) => (
                <div
                  className="flex gap-4 w-full justify-between items-center"
                  key={index}
                >
                  <Material material={material} />
                </div>
              ))}
              <AddMaterialButton />
            </div>
          </div>
        ) : (
          <></>
        )
      }
    </div>
  );
};

export default Module;
