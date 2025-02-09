const Rectangle = ({
  top,
  left,
  d,
}: {
  top: string;
  left: string;
  d: string;
}) => {
  return (
    <svg
      className={`w-[420px] h-[688px] mt-[${top}] ml-[${left}] absolute fill-none`}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 420 688"
    >
      <path className="fill-[#D9D9D9] stroke-black" d={d} />
    </svg>
  );
};

export default Rectangle;
