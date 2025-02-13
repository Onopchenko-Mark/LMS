"use client";
import IconButton from "@/components/IconButton";
import { useRef, useState } from "react";

const ProfileModal = () => {
  const modalRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(true);

  return (
    isOpen && (
      <div
        ref={modalRef}
        className="absolute inset-0 p-2.5 bg-black backdrop-blur-xl justify-center items-center gap-2.5 inline-flex overflow-hidden"
      >
        <div className="px-32 py-12 bg-white rounded-2xl flex-col justify-start items-center gap-12 inline-flex overflow-hidden relative">
          <IconButton
            onClick={() => setIsOpen(false)}
            icon={"close"}
            className="absolute top-4 right-4"
          />
          <div className="self-stretch text-center text-[#292e4a] text-3xl font-medium font-['Inter']">
            My Profile
          </div>
          <div className="self-stretch h-[689px] flex-col justify-start items-center gap-4 flex">
            <div className="flex-col justify-start items-start gap-2 flex">
              <div className="w-[200px] h-[200px] bg-[#d9d9d9] rounded-full" />
              <div className="self-stretch text-center text-[#565da1] text-base font-normal font-['Inter'] underline">
                Edit Profile Photo
              </div>
            </div>
            <div className="flex-col justify-start items-start gap-1.5 flex">
              <div className="text-[#292e4a] text-sm font-medium font-['Inter']">
                Name
              </div>
              <div className="w-[353px] px-4 py-[18px] bg-white rounded-[10px] border border-[#d8dadc] justify-start items-center gap-2.5 inline-flex">
                <div className="grow shrink basis-0 text-black/50 text-base font-normal font-['Inter'] leading-tight">
                  John Doe
                </div>
              </div>
            </div>
            <div className="flex-col justify-start items-start gap-1.5 flex">
              <div className="text-[#292e4a] text-sm font-medium font-['Inter']">
                Email
              </div>
              <div className="w-[353px] px-4 py-[18px] bg-white rounded-[10px] border border-[#d8dadc] justify-start items-center gap-2.5 inline-flex">
                <div className="grow shrink basis-0 text-black/50 text-base font-normal font-['Inter'] leading-tight">
                  email@example.com
                </div>
              </div>
            </div>
            <div className="flex-col justify-start items-start gap-1.5 flex">
              <div>
                <span className="text-[#292e4a] text-sm font-medium font-['Inter']">
                  About You{" "}
                </span>
                <span className="text-[#8c92a7] text-sm font-medium font-['Inter']">
                  (50 words max)
                </span>
              </div>
              <div className="w-[353px] h-[138px] px-4 py-[18px] bg-white rounded-[10px] border border-[#d8dadc] justify-start items-start gap-2.5 inline-flex">
                <div className="grow shrink basis-0 text-black/50 text-base font-normal font-['Inter'] leading-tight">
                  I am ....
                </div>
              </div>
            </div>
            <div className="self-stretch h-[79px] flex-col justify-start items-start gap-1.5 flex">
              <div className="text-[#292e4a] text-sm font-medium font-['Inter']">
                Password
              </div>
              <div className="self-stretch justify-start items-center gap-2 inline-flex">
                <div className="grow shrink basis-0 h-14 px-4 py-[18px] bg-white rounded-[10px] border border-[#d8dadc] justify-start items-center gap-2.5 flex">
                  <div className="grow shrink basis-0 text-black/50 text-base font-normal font-['Inter'] leading-tight">
                    **************
                  </div>
                </div>
                <div className="px-8 py-3 rounded-lg border border-[#292e4a] justify-center items-center flex">
                  <div className="text-center text-[#292e4a] text-base font-normal font-['Inter']">
                    Reset
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="px-8 py-3 bg-[#292e4a] rounded-lg shadow-[0px_2px_4px_0px_rgba(104,112,192,0.35)] shadow-[inset_0px_0px_8px_0px_rgba(104,112,192,0.20)] justify-center items-center inline-flex">
            <div className="text-center text-white text-base font-normal font-['Inter']">
              Save
            </div>
          </div>
        </div>
      </div>
    )
  );
};

export default ProfileModal;
