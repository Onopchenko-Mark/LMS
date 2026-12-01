import { LucideIcon } from "lucide-react";

type FloatingTextProps = {
  positionStyles: string;
  text: string;
  Icon: LucideIcon;
};

// Decorative pill beside the landing hero; shown only on wide screens, where it has room.
const FloatingText = ({ positionStyles, text, Icon }: FloatingTextProps) => (
  <div
    className={`absolute h-fit w-fit px-6 py-3 bg-white/40 rounded-full backdrop-blur-sm items-center gap-8 shadow-small hidden 2xl:inline-flex ${positionStyles}`}
  >
    <div className="label-reg text-lms-black-200 w-fit">{text}</div>
    <Icon color="#6870c0" aria-hidden />
  </div>
);

export default FloatingText;
