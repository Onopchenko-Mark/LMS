import React from "react";

type TextHighlightProps = {
  color: "green" | "yellow" | "red";
  text: string;
};

type ElementColors = {
  textColor: string;
  bgColor: string;
};

const colorMap: Record<TextHighlightProps["color"], ElementColors> = {
  green: {
    textColor: "text-[#1B9936]",
    bgColor: "bg-[#44A559]/30",
  },
  yellow: {
    textColor: "text-[#DABB0F]",
    bgColor: "bg-[#BCB92B]/30",
  },
  red: {
    textColor: "text-[#A52310]",
    bgColor: "bg-[#DB3920]/30",
  },
};

const TextHighlight = ({ color, text }: TextHighlightProps) => {
  const { textColor, bgColor } = colorMap[color];
  return (
    <div
      className={`h-fit px-3 py-1 rounded-lg shadow-small backdrop-blur-blur justify-center items-center inline-flex ${bgColor}`}
    >
      <div className={`label ${textColor} `}>{text}</div>
    </div>
  );
};

export default TextHighlight;
