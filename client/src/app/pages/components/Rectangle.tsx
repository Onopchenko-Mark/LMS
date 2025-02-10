import { JSX } from "react";

const Rectangle = ({
  className,
  d,
}: {
  className: string;
  d: string;
}): JSX.Element => {
  return (
    <svg
      className={"fill-none" + className}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 420 688"
    >
      <path className="fill-[#D9D9D9] stroke-black" d={d} />
    </svg>
  );
};

export default Rectangle;
