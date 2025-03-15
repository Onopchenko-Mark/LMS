"use client";
import Button from "@/components/Buttons/Button";
import IconButton from "@/components/Buttons/IconButton";
import { Dispatch, SetStateAction, useState, useEffect } from "react";
import api from "@/utils/axiosInstance";
import { AxiosError } from "axios";
import toast from "react-hot-toast";
import handleAxiosError from "@/utils/handleAxiosError";
import Image from "next/image";
import Input from "@/components/Inputs/Input";

interface UserProfileData {
  username: string;
  email: string;
  about: string;
  profilePicture?: string | null;
}

type ProfileModalProps = {
  setIsProfileOpen: Dispatch<SetStateAction<boolean>>;
  handleLogout: () => void;
  refreshUserProfile: () => Promise<void>;
};

const ProfileModal = ({
  setIsProfileOpen,
  handleLogout,
  refreshUserProfile, // The refresh function
}: ProfileModalProps) => {
  const handleSaveProfile = async (formData: FormData) => {
    try {
      await api.patch("/users/me", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      toast.success("Profile updated successfully!");
      setIsProfileOpen(false);
      await refreshUserProfile(); // Refresh the user profile after updating
    } catch (error) {
      const errorMessage =
        error instanceof AxiosError
          ? error.response?.data?.message || error.message
          : "An unexpected error occurred.";
      toast.error(errorMessage);
    }
  };

  // Define state variables
  const [nameInputValue, setNameInputValue] = useState("");
  const [emailInputValue, setEmailInputValue] = useState("");
  const [aboutTextAreaValue, setAboutTextAreaValue] = useState("");
  const [passwordInputValue, setPasswordInputValue] = useState("");
  const [profilePictureFile, setProfilePictureFile] = useState<File | null>(
    null
  );
  const [profilePicturePreview, setProfilePicturePreview] = useState<
    string | null
  >(null);
  const [currentNameInputValue, setCurrentNameInputValue] = useState("");
  const [currentEmailInputValue, setCurrentEmailInputValue] = useState("");
  const [currentAboutTextAreaValue, setCurrentAboutTextAreaValue] =
    useState("");
  const [currentUserProfile, setCurrentUserProfile] =
    useState<UserProfileData | null>(null);

  // Fetch the user profile
  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const response = await api.get("/session");
        if (response.data && response.data.user) {
          const userData = response.data.user;
          setCurrentUserProfile(userData);
          setCurrentNameInputValue(userData.username || "Your Name");
          setCurrentEmailInputValue(userData.email || "youremail@example.com");
          setCurrentAboutTextAreaValue(userData.about || "I am...");

          // Set the profile picture preview if present
          if (userData.profilePicture) {
            setProfilePicturePreview(userData.profilePicture);
          } else {
            setProfilePicturePreview(null);
          }
        } else {
          toast.error("Could not load profile information.");
        }
      } catch (error) {
        if (error instanceof AxiosError) {
          handleAxiosError(error);
        } else {
          toast.error("Failed to load profile information.");
        }
      }
    };

    fetchUserProfile();
  }, []);

  const handleProfilePictureChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      setProfilePictureFile(file);
      setProfilePicturePreview(URL.createObjectURL(file)); // For preview
    } else {
      setProfilePictureFile(null);
      setProfilePicturePreview(
        currentUserProfile?.profilePicture
          ? `/profile-images/${currentUserProfile.profilePicture}`
          : null
      );
    }
  };

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    const formData = new FormData();
    formData.append("name", nameInputValue);
    formData.append("email", emailInputValue);
    formData.append("about", aboutTextAreaValue);
    formData.append("password", passwordInputValue);

    if (profilePictureFile) {
      formData.append("profilePicture", profilePictureFile);
    }

    handleSaveProfile(formData);
  };

  return (
    <div
      className="fixed inset-0 backdrop-blur-sm justify-center items-center gap-2.5 inline-flex z-50 py-12"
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
            <div className="w-[200px] h-[200px] rounded-full overflow-hidden">
              {profilePicturePreview ? (
                <Image
                  src={profilePicturePreview} // base64 image source
                  alt="Profile Preview"
                  className="w-full h-full object-cover"
                  width={128}
                  height={128}
                />
              ) : (
                <div className="w-full h-full bg-[#d9d9d9]" />
              )}
            </div>
            <label
              htmlFor="profilePictureInput"
              className="w-full text-center label text-lms-purple-600 underline cursor-pointer"
            >
              Edit Profile Photo
            </label>
            <input
              type="file"
              id="profilePictureInput"
              name="profilePicture"
              accept="image/*"
              className="hidden"
              onChange={handleProfilePictureChange}
            />
          </div>
          <form
            onSubmit={onSubmit}
            className="w-full h-fit flex flex-col gap-4"
          >
            <Input
              type="text"
              name="name"
              placeholder={currentNameInputValue}
              label={"Name"}
              value={nameInputValue}
              onChange={(e) => setNameInputValue(e.target.value)}
            />
            <Input
              type="text"
              name="email"
              placeholder={currentEmailInputValue}
              label={"Email"}
              value={emailInputValue}
              onChange={(e) => setEmailInputValue(e.target.value)}
            />

            <Input
              type="textarea"
              label={"About You"}
              name={"about"}
              placeholder={currentAboutTextAreaValue}
              rows={3}
              value={aboutTextAreaValue}
              onChange={(e) => setAboutTextAreaValue(e.target.value)}
            />
          </form>
          <div className="w-full h-fit flex justify-center items-center gap-4">
            <Input
              label={"Password"}
              name={"password"}
              required
              placeholder="**************"
              type="password"
              value={passwordInputValue}
              onChange={(e) => setPasswordInputValue(e.target.value)}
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
            appearanceType="normal"
            onClick={onSubmit}
          />
        </div>
      </div>
    </div>
  );
};

export default ProfileModal;
