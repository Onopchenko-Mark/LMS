import { useRouter } from "next/navigation";

const CreateCourseCard = () => {
  const router = useRouter();

  return (
    <button
      className="relative w-full h-full overflow-hidden grid rounded-xl shadow-[0px_0px_8px_rgba(104,112,192,0.30)] justify-center items-center gap-2.5 border-[2px] border-[#565DA1]"
      onClick={() => router.push("/createCourse")}
    >
      <div className="flex flex-col justify-start items-center">
        <div data-svg-wrapper className="relative">
          <svg
            width="100"
            height="500"
            viewBox="0 0 96 96"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M48 20V76M20 48H76"
              stroke="#6870C0"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div className="self-stretch text-center text-[#6870C0] text-[16px] font-inter font-semibold break-words">
          Create a new course
        </div>
      </div>
    </button>
  );
};

export default CreateCourseCard;
