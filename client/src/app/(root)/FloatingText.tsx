import { Bug, Lightbulb } from "lucide-react";
import { FC, SVGProps } from "react";

type FloatingTextProps = {
  positionStyles: string;
  text: string;
  icon: "bug" | "lightbulb";
};

const iconMap: Record<
  FloatingTextProps["icon"],
  FC<SVGProps<SVGSVGElement>>
> = {
  bug: Bug,
  lightbulb: Lightbulb,
};

const FloatingText = ({ positionStyles, text, icon }: FloatingTextProps) => {
  const Icon = iconMap[icon];

  return (
    <div
      className={`absolute h-fit w-fit px-6 py-3 bg-white/40 rounded-full backdrop-blur-sm justify-start items-center gap-8 shadow-small inline-flex ${positionStyles}`}
    >
      <div className="label-reg text-lms-black-200 w-fit">{text}</div>
      <Icon color="#6870c0" />
    </div>
  );
};

export default FloatingText;
{
  /* <div className="absolute right-[16.3vw] top-[50.8vh] w-[19.2vw] h-[2.38vw] p-4 rounded-full bg-white/40 shadow-[0px_0px_8px_rgba(41,46,72,0.1)] backdrop-blur-4 justify-between items-center flex">
  <div className="text-center text-[#1C2345] text-[0.926vw] font-inter font-normal">
    Realtime coding collaboration
  </div>
  <Bug />
</div>; */
}
