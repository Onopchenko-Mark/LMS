"use client";
import IconButton from "@/components/IconButton";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useEffect, useState } from "react";
import NavElement from "./NavElement";
import { useAuth } from "@/contexts/AuthContext";
import Button from "@/components/Button";
import { useRouter } from "next/navigation";

export type NavMenus = "in" | "manage" | "explore";

const NavElementLabel: Record<NavMenus, string> = {
  in: "Courses I'm Enrolled In",
  manage: "Courses I'm Managing",
  explore: "Explore Courses",
};

const Navigation = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [selected, setSelected] = useState<NavMenus>("in");
  const [navElementOrder, setNavElementOrder] = useState<NavMenus[]>([
    "in",
    "manage",
    "explore",
  ]);

  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (collapsed) setNavElementOrder([selected]);
    else setNavElementOrder(["in", "manage", "explore"]);
  }, [collapsed, selected]);

  const handleSettingsClick = () => {
    router.push("/settings");
  };

  return user ? (
    <div className="absolute top-4 right-4 h-fit w-fit flex-col justify-end items-end gap-6 inline-flex">
      {/* PROFILE SECTION */}
      <div className="self-stretch justify-end items-center gap-8 inline-flex">
        <div className="justify-start items-center gap-2 flex">
          {/* TODO: profile image goes here */}
          <div className="w-10 h-10 bg-[#d9d9d9] rounded-full" />
          <div className="flex-col justify-center items-start inline-flex">
            <div className="label-bold">Username</div>
            <div className="label-sm">email@example.com</div>
          </div>
        </div>
        <IconButton icon="settings" onClick={() => handleSettingsClick()} />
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
  ) : (
    <nav className="flex gap-4 items-center absolute top-4 right-4 z-50">
      <Button
        text={"Log In"}
        appearanceType={"normal"}
        onClick={() => router.push("/login")}
      />
      <Button
        text={"Sign Up"}
        appearanceType={"hollow"}
        onClick={() => router.push("/signup")}
      />
    </nav>
  );
};

export default Navigation;
