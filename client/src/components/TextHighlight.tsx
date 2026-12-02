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
    textColor: "text-green-800", // #166534 on #dcfce7, 6.49:1
    bgColor: "bg-green-100",
  },
  yellow: {
    textColor: "text-amber-800", // #92400e on #fef3c7, 6.37:1
    bgColor: "bg-amber-100",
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
      className={`h-fit px-3 py-1 rounded-lg shadow-small justify-center items-center inline-flex ${bgColor}`}
    >
      <div className={`label ${textColor} `}>{text}</div>
    </div>
  );
};

export default TextHighlight;
