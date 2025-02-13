"use client";
import Button from "@/components/Buttons/Button";
import IconButton from "@/components/Buttons/IconButton";
import Input from "@/components/Inputs/Input";
import PasswordInput from "@/components/Inputs/PasswordInput";
import TextArea from "@/components/Inputs/TextArea";
import { useAuth } from "@/contexts/AuthContext";
import { Dispatch, SetStateAction } from "react";

type ProfileModalProps = {
  setIsProfileOpen: Dispatch<SetStateAction<boolean>>;
};

const ProfileModal = ({ setIsProfileOpen }: ProfileModalProps) => {
  const { logout } = useAuth();

  return (
    <div
      className="absolute w-full h-full backdrop-blur-sm justify-center items-center gap-2.5 inline-flex z-50 py-12"
      style={{
        background:
          "radial-gradient(105.86% 61.37% at 50% 50%, rgba(0, 0, 0, 0.60) 0%, rgba(58, 58, 58, 0.60) 100%)",
      }}
    >
      <div className="px-24 w-[35vw] max-h-[80vh] py-12 bg-white rounded-2xl flex-col justify-start items-center gap-12 inline-flex overflow-y-scroll relative no-scrollbar">
        <IconButton
          onClick={() => setIsProfileOpen(false)}
          icon={"close"}
          className="absolute top-4 right-4"
        />
        <h3 className="w-full text-center">My Profile</h3>
        <div className="self-stretch h-fit flex-col justify-start items-center gap-4 flex">
          <div className="flex-col justify-start items-start gap-2 flex">
            {/* TODO: replace with profile picture */}
            <div className="w-[200px] h-[200px] bg-[#d9d9d9] rounded-full" />
            <div className="w-full text-center label text-lms-purple-600 underline cursor-pointer">
              Edit Profile Photo
            </div>
          </div>
          <Input name="name" placeholder="Your Name" label={"Name"} />
          <Input
            name="email"
            placeholder="youremail@example.com"
            label={"Email"}
          />

          <TextArea
            label={"About You"}
            name={"about"}
            placeholder="I am a..."
            rows={3}
          />

          <div className="w-full h-fit flex flex-col gap-2">
            <PasswordInput name="Password" />
            <div className="label-sm text-lms-black-200 font-medium w-full text-right cursor-pointer underline underline-offset-1">
              Change Password
            </div>
          </div>
        </div>
        <div className="w-full h-fit flex justify-center items-center gap-4">
          <Button
            text="Sign Out"
            appearanceType="hollow"
            onClick={() => logout()}
          />
          <Button text="Save Changes" appearanceType={"normal"} />
        </div>
      </div>
    </div>
  );
};

export default ProfileModal;
