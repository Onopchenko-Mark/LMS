"use client";
import IconButton from "@/components/Buttons/IconButton";
import {
  ChartBarBig as ManageCoursesIcon,
  Book as CoursesInIcon,
  Compass as ExploreCoursesIcon,
  FileCode as CodeEditorIcon,
} from "lucide-react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useState, useEffect } from "react";
import NavElement, { NavElementProps } from "./NavElement";
import { useAuth } from "@/AuthContext";
import Button from "@/components/Buttons/Button";
import { usePathname, useRouter } from "next/navigation";
import ProfileModal from "./ProfileModal";
import LinkButton from "@/components/Buttons/LinkButton";
import api from "@/utils/axiosInstance";
import { AxiosError } from "axios";
import handleAxiosError from "@/utils/handleAxiosError";
import toast from "react-hot-toast";
import Image from "next/image";

const NavElements: Record<string, NavElementProps> = {
  in: {
    label: "Courses I'm Enrolled In",
    Icon: CoursesInIcon,
    active: false,
    url: "/currentCourses",
  },
  manage: {
    label: "Courses I'm Managing",
    Icon: ManageCoursesIcon,
    active: false,
    url: "/manageCourses",
  },
  explore: {
    label: "Explore Courses",
    Icon: ExploreCoursesIcon,
    active: false,
    url: "/exploreCourses",
  },
  editor: {
    label: "Code Editor",
    Icon: CodeEditorIcon,
    active: false,
    url: "/codeEditor",
  },
} as const;

type NavElementNames = keyof typeof NavElements;
type NavElementUrl = (typeof NavElements)[keyof typeof NavElements]["url"];

// Maps a page that the user is on to the corresponding navigation menu to highlight it
const pagesMap: Record<NavElementUrl, NavElementNames> = {
  "/currentCourses": "in",
  "/manageCourses": "manage",
  "/exploreCourses": "explore",
  "/codeEditor": "editor",
};

const Navigation = () => {
  const [collapsed, setCollapsed] = useState(true);
  const [selected, setSelected] = useState<NavElementNames>("in");
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [profilePicture, setProfilePicture] = useState<string | null>(null);
  const [username, setUsername] = useState<string>("");
  const router = useRouter();
  const { user, logout } = useAuth();

  // Set selected based on current path
  const currentPath = usePathname();
  const selectedFromPath = pagesMap[currentPath];
  if (selectedFromPath && selected !== selectedFromPath)
    setSelected(selectedFromPath);

  const navElementOrder: NavElementNames[] = collapsed
    ? [selected]
    : ["in", "manage", "explore", "editor"];

  const onNavElementClick = (element: NavElementNames) => {
    setSelected(element);
    router.push(
      `/${
        element === "in"
          ? "currentCourses"
          : element === "manage"
          ? "manageCourses"
          : element === "editor"
          ? "codeEditor"
          : "exploreCourses"
      }`
    );
  };

  // Function to fetch user profile
  const fetchUserProfile = async () => {
    try {
      const response = await api.get("/session");
      if (response.data && response.data.user) {
        const userData = response.data.user;
        setProfilePicture(userData.profilePicture || null); // Set profile picture
        setUsername(userData.username); // Set username
      }
    } catch (error) {
      if (error instanceof AxiosError) {
        handleAxiosError(error);
      } else {
        toast.error("Failed to load profile information.");
      }
    }
  };

  useEffect(() => {
    if (user) {
      setUsername(user.username); // Set initial username from user object
      fetchUserProfile(); // Fetch latest profile info
    }
  }, [user]);

  const handleLogOut = () => {
    logout();
    setIsProfileOpen(false);
  };

  return user ? (
    <>
      {/* Profile Modal */}
      {isProfileOpen && (
        <ProfileModal
          handleLogout={handleLogOut}
          setIsProfileOpen={setIsProfileOpen}
          refreshUserProfile={fetchUserProfile}
        />
      )}
      {/* Navigation */}
      <div
        className="absolute top-4 right-4 h-fit w-fit flex-col justify-end items-end gap-6 inline-flex z-40"
        id="navigation"
      >
        {/* PROFILE SECTION */}
        <div className="self-stretch justify-end items-center gap-8 inline-flex">
          <div className="justify-start items-center gap-2 flex">
            {/* Profile Image */}
            <div className="w-10 h-10 rounded-full overflow-hidden">
              {profilePicture ? (
                <Image
                  width={500}
                  height={500}
                  src={profilePicture} // Use base64-encoded profile picture or image URL
                  alt="Profile Picture"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-[#d9d9d9]" />
              )}
            </div>
            <div className="label-bold">{username}</div>{" "}
            {/* Render local username state */}
          </div>

          <IconButton icon="settings" onClick={() => setIsProfileOpen(true)} />
        </div>
        {/* NAVIGATION OPTIONS */}
        <div className="w-[16vw] h-fit relative justify-end items-end gap-3 inline-flex flex-col">
          <nav className="absolute -left-8 top-0 cursor-pointer">
            {collapsed ? (
              <ChevronUp
                color="var(--black-200)"
                size={28}
                onClick={() => setCollapsed(!collapsed)}
              />
            ) : (
              <ChevronDown
                color="var(--black-200)"
                size={28}
                onClick={() => setCollapsed(!collapsed)}
              />
            )}
          </nav>
          {navElementOrder.map((element, index) => (
            <NavElement
              key={index}
              Icon={NavElements[element].Icon}
              label={NavElements[element].label}
              active={selected === element}
              onClick={() => onNavElementClick(element)}
              url={NavElements[element].url}
            />
          ))}
        </div>
      </div>
    </>
  ) : (
    <nav className="flex gap-4 items-center absolute top-4 right-4 z-50">
      <LinkButton text={"Log In"} href="/login" />
      <Button
        text={"Sign Up"}
        appearance={"hollow"}
        onClick={() => router.push("/signup")}
      />
    </nav>
  );
};

export default Navigation;
