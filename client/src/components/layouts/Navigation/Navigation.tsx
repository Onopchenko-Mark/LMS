"use client";
import IconButton from "@/components/Buttons/IconButton";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import NavElement from "./NavElement";
import { useAuth } from "@/contexts/AuthContext";
import Button from "@/components/Buttons/Button";
import { usePathname, useRouter } from "next/navigation";
import ProfileModal from "../ProfileModal/ProfileModal";
import LinkButton from "@/components/Buttons/LinkButton";

export type NavMenus = "in" | "manage" | "explore";

const NavElementLabel: Record<NavMenus, string> = {
  in: "Courses I'm Enrolled In",
  manage: "Courses I'm Managing",
  explore: "Explore Courses",
};

const pagesMap: Record<string, NavMenus> = {
  "/currentCourses": "in",
  "/manageCourses": "manage",
  "/exploreCourses": "explore",
};

const Navigation = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [selected, setSelected] = useState<NavMenus>("in");
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // Set selected based on current path
  const currentPath = usePathname();
  const selectedFromPath = pagesMap[currentPath];
  if (selectedFromPath && selected !== selectedFromPath)
    setSelected(selectedFromPath);

  const navElementOrder: NavMenus[] = collapsed
    ? [selected]
    : ["in", "manage", "explore"];

  const { user, logout } = useAuth();
  const router = useRouter();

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
        />
      )}
      {/* Navigation */}
      <div className="absolute top-4 right-4 h-fit w-fit flex-col justify-end items-end gap-6 inline-flex z-40">
        {/* PROFILE SECTION */}
        <div className="self-stretch justify-end items-center gap-8 inline-flex">
          <div className="justify-start items-center gap-2 flex">
            {/* TODO: profile image goes here */}
            <div className="w-10 h-10 bg-[#d9d9d9] rounded-full" />

            <div className="label-bold">{user.username}</div>
          </div>

          <IconButton icon="settings" onClick={() => setIsProfileOpen(true)} />
        </div>
        {/* NAVIGATION OPTIONS */}
        <div className="w-full h-fit relative justify-end items-end gap-3 inline-flex flex-col">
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
              icon={element}
              label={NavElementLabel[element]}
              selected={selected}
              setSelected={setSelected}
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
        appearanceType={"hollow"}
        onClick={() => router.push("/signup")}
      />
    </nav>
  );
};

export default Navigation;
