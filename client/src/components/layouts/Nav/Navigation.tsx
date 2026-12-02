"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Settings } from "lucide-react";
import { AxiosError } from "axios";
import toast from "react-hot-toast";
import { useAuth } from "@/context/AuthContext";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import ProfileModal from "./ProfileModal";

// The site pages. `also` is a route outside the page's own URL that belongs to the same section.
const PAGES = [
  { label: "Dashboard", url: "/dashboard" },
  { label: "My Enrollments", url: "/currentCourses" },
  { label: "My Courses", url: "/manageCourses", also: "/createCourse" },
  { label: "Explore Courses", url: "/exploreCourses" },
];

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lms-purple-500";

// The bar across the top of every page: the wordmark, the site pages and the profile.
// On small screens the pages move to a second row that scrolls sideways.
const Navigation = () => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [profilePicture, setProfilePicture] = useState<string | null>(null);
  const [username, setUsername] = useState<string>("");
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const fetchUserProfile = async () => {
    try {
      const response = await api.get("/session");
      if (response.data && response.data.user) {
        setProfilePicture(response.data.user.profilePicture || null);
        setUsername(response.data.user.username);
      }
    } catch (error) {
      if (error instanceof AxiosError) handleAxiosError(error);
      else toast.error("Failed to load profile information.");
    }
  };

  useEffect(() => {
    if (user) {
      setUsername(user.username); // shown at once, then replaced by the latest profile
      fetchUserProfile();
    }
  }, [user]);

  const handleLogOut = () => {
    logout();
    setIsProfileOpen(false);
  };

  return (
    <header id="navigation" className="border-b border-lms-black-100/25 bg-white/70">
      <div className="flex flex-wrap items-center gap-x-8 px-gutter md:h-14 md:flex-nowrap">
        <Link
          href={user ? "/dashboard" : "/"}
          className={`flex h-14 shrink-0 items-center gap-2 text-lg font-semibold tracking-tight text-lms-black-600 ${focusRing}`}
        >
          <NestMark />
          CourseNest
        </Link>

        {user ? (
          <>
            <nav
              aria-label="Main"
              className="no-scrollbar order-last -mx-3 flex w-[calc(100%+1.5rem)] overflow-x-auto md:order-none md:mx-0 md:w-auto md:self-stretch"
            >
              {PAGES.map(({ label, url, also }) => {
                const active = [url, also].some((p) => p && (pathname === p || pathname.startsWith(`${p}/`)));
                return (
                  <Link
                    key={url}
                    href={url}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex h-11 shrink-0 items-center whitespace-nowrap px-3 text-sm font-medium transition-colors md:h-full ${focusRing} focus-visible:-outline-offset-2 ${
                      active
                        ? "text-lms-black-600 after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-lms-purple-500"
                        : "text-lms-black-200 hover:text-lms-black-600"
                    }`}
                  >
                    {label}
                  </Link>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => setIsProfileOpen(true)}
              aria-label={`Profile and settings for ${username}`}
              className={`ml-auto flex h-10 min-w-0 items-center gap-2.5 rounded-full pl-1 pr-3 text-lms-black-200 transition-colors hover:bg-lms-black-100/15 hover:text-lms-black-600 ${focusRing}`}
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-white text-sm font-semibold text-lms-purple-600 ring-1 ring-lms-black-100/30">
                {profilePicture ? (
                  <Image width={64} height={64} src={profilePicture} alt="" className="h-full w-full object-cover" />
                ) : (
                  username.charAt(0).toUpperCase()
                )}
              </span>
              <span className="hidden max-w-40 truncate text-sm font-medium text-lms-black-600 lg:block">{username}</span>
              <Settings size={16} className="shrink-0" />
            </button>
          </>
        ) : (
          <nav aria-label="Account" className="ml-auto flex items-center gap-2">
            <Link
              href="/login"
              className={`flex h-9 items-center rounded-lg px-3 text-sm font-medium text-lms-black-300 hover:text-lms-black-600 ${focusRing}`}
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className={`flex h-9 items-center rounded-lg bg-lms-black-600 px-4 text-sm font-medium text-lms-white hover:bg-lms-black-400 ${focusRing}`}
            >
              Sign up
            </Link>
          </nav>
        )}
      </div>

      {isProfileOpen && (
        <ProfileModal
          handleLogout={handleLogOut}
          setIsProfileOpen={setIsProfileOpen}
          refreshUserProfile={fetchUserProfile}
        />
      )}
    </header>
  );
};

export default Navigation;

// A nest seen from the side: the rim, the bowl and one woven strand
const NestMark = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" strokeWidth="2" strokeLinecap="round">
    <path d="M3 10.5c0 5 4 8.5 9 8.5s9-3.5 9-8.5" stroke="var(--purple-500)" />
    <path d="M7 13.5c1.3 1.5 3 2.3 5 2.3s3.7-.8 5-2.3" stroke="var(--purple-500)" opacity="0.5" />
    <ellipse cx="12" cy="10.5" rx="9" ry="3.5" stroke="var(--purple-600)" />
  </svg>
);
