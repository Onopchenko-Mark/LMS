"use client";
import Button from "@/components/Buttons/Button";
import IconButton from "@/components/Buttons/IconButton";
import Input from "@/components/Inputs/Input";
import PasswordInput from "@/components/Inputs/PasswordInput";
import TextArea from "@/components/Inputs/TextArea";
import { Dispatch, SetStateAction, useState } from "react";
import api from "@/utils/axiosInstance";
import { AxiosError } from "axios";
import toast from "react-hot-toast";

// Define the type for profileData to fix the 'any' type error
interface ProfileUpdateData {
  name: string;
  email: string;
  about?: string; // Optional 'about' field
  password?: string; // Optional 'password' field
}

type ProfileModalProps = {
  setIsProfileOpen: Dispatch<SetStateAction<boolean>>;
  handleLogout: () => void;
};

const ProfileModal = ({
  setIsProfileOpen,
  handleLogout,
}: ProfileModalProps) => {
  // Define handleSaveProfile inside the component scope
  const handleSaveProfile = async (profileData: ProfileUpdateData) => {
    try {
      const response = await api.patch("/users/me", profileData); // Use api instance
      toast.success("Profile updated successfully!");
      setIsProfileOpen(false); // Close the modal after saving
    } catch (error) {
      const errorMessage =
        error instanceof AxiosError
          ? error.response?.data?.message || error.message
          : "An unexpected error occurred.";
      toast.error(errorMessage);
    }
  };

  // Define state variables for input fields - You'll need to add these for a functional form
  const [nameInputValue, setNameInputValue] = useState("");
  const [emailInputValue, setEmailInputValue] = useState("");
  const [aboutTextAreaValue, setAboutTextAreaValue] = useState("");
  const [passwordInputValue, setPasswordInputValue] = useState("");

  // Example form submission logic (you'll need to adapt to your form to collect input values and call handleSaveProfile)
  const onSubmit = (event: React.FormEvent) => {
    // Type the event
    event.preventDefault(); // Prevent default form submission
    const profileData: ProfileUpdateData = {
      // Apply the type here as well for clarity and type safety
      name: nameInputValue,
      email: emailInputValue,
      about: aboutTextAreaValue,
      password: passwordInputValue, // Include password if you intend to send it, even if empty for no password change
    };
    handleSaveProfile(profileData);
  };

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
          <form
            onSubmit={onSubmit}
            className="w-full h-fit flex flex-col gap-4"
          >
            <Input
              name="name"
              placeholder="Your Name"
              label={"Name"}
              value={nameInputValue}
              onChange={(e) => setNameInputValue(e.target.value)}
            />
            <Input
              name="email"
              placeholder="youremail@example.com"
              label={"Email"}
              value={emailInputValue}
              onChange={(e) => setEmailInputValue(e.target.value)}
            />

            <TextArea
              label={"About You"}
              name={"about"}
              placeholder="I am a..."
              rows={3}
              value={aboutTextAreaValue}
              onChange={(e) => setAboutTextAreaValue(e.target.value)}
            />
          </form>

          <div className="w-full h-fit flex flex-col gap-2">
            <input
              required
              className="w-full px-4 py-4 bg-white rounded-lg border border-[#d8dadc] justify-start label items-center gap-2.5 inline-flex"
              placeholder="**************"
              type="password"
              value={passwordInputValue} // Bind state value
              onChange={(e) => {
                setPasswordInputValue(e.target.value);
              }}
            />

            {/*<div className="label-sm text-lms-black-200 font-medium w-full text-right cursor-pointer underline underline-offset-1">
              Change Password
            </div> */}
          </div>
        </div>
        <div className="w-full h-fit flex justify-center items-center gap-4">
          <Button
            text="Sign Out"
            appearanceType="hollow"
            onClick={handleLogout}
          />
          <Button
            text="Save Changes"
            appearanceType={"normal"}
            onClick={onSubmit}
          />
        </div>
      </div>
    </div>
  );
};

export default ProfileModal;
