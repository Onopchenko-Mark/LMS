import { JSX } from "react";
import Rectangle from "./components/Rectangle";
import Button from "@/components/Button";
import BugOutline from "./components/BugOutline";

const Landing_Page = (): JSX.Element => {
  return (
    <div className="bg-[#F0F4F8] relative min-h-screen w-full">
      {/* rectangles */}
      <div className="w-full h-full absolute inset-0 overflow-hidden">
        <Rectangle
          className="w-[30vw] h-[80vh] absolute left-[0.81vw] top-[1.3vh]"
          d={"M419 616.577V102.893L0.5 0.636879V686.909L419 616.577Z"}
        />
        <Rectangle
          className="w-[30vw] h-[80vh] absolute right-[1.82vw] top-[13.3vh]"
          d={"M0.5 616.577V102.893L419 0.636879V686.909L0.5 616.577Z"}
        />
      </div>

      {/* buttons */}
      <div className="absolute top-4 right-4 flex gap-4">
        <Button text={"Log In"} appearanceType={"normal"} />
        <Button text={"Sign Up"} appearanceType={"hollow"} />
      </div>

      <div className="absolute inset-0 flex items-center justify-center flex-col gap-6">
        {/* titles */}
        <>
          <h1 className="text-[#1C2345] text-[5.56vw] font-normal font-inter text-center">
            Redefining Coding
            <br />
            Education
          </h1>
          <h2 className="text-[#8C92A7] text-[0.810vw] font-normal font-inter text-center max-w-[25.8vw]">
            Create and join interactive online coding courses. Work in teams or
            solo to solve coding challenges and learn at lightning speed through
            practice and experience.
          </h2>
        </>

        {/* search */}
        <div className="w-[24.4vw] h-[2.28vh] p-4 rounded-lg border-2 border-white/50 flex items-center gap-6">
          <div className="text-center text-[#8C92A7] text-[0.810vw] font-inter font-light">
            Find the course that’s right for you
          </div>
          <Button
            buttonStyles={"w-[6.77vw] h-[1.92vh]"}
            textStyles={"text-[0.926vw]"}
            text={"Search"}
            appearanceType={"normal"}
          />
        </div>

        {/* floating texts */}
        <div className="absolute left-[15.3vw] top-[40.4vh] w-[19.2vw] h-[2.38vw] p-4 rounded-full bg-white/40 shadow-[0px_0px_8px_rgba(41,46,72,0.1)] backdrop-blur-4 justify-between items-center flex">
          <div className="text-center text-[#1C2345] text-[0.926vw] font-inter font-normal">
            Realtime coding collaboration
          </div>
          <div data-svg-wrapper>
            <BugOutline />
          </div>
        </div>
        <div className="absolute right-[16.3vw] top-[50.8vh] w-[19.2vw] h-[2.38vw] p-4 rounded-full bg-white/40 shadow-[0px_0px_8px_rgba(41,46,72,0.1)] backdrop-blur-4 justify-between items-center flex">
          <div className="text-center text-[#1C2345] text-[0.926vw] font-inter font-normal">
            Realtime coding collaboration
          </div>
          <div data-svg-wrapper>
            <BugOutline />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing_Page;
