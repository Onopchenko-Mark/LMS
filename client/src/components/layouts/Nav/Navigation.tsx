"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Settings } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { isPrivatePath } from "@/constants/paths";
import ProfileModal from "./ProfileModal";

// The site pages. `also` is a route outside the page's own URL that belongs to the same section;
// `short` is the label below lg, so the pages fit across a phone and beside the profile on a tablet.
const PAGES = [
  { label: "Dashboard", url: "/dashboard" },
  { label: "My Enrollments", short: "Enrolled", url: "/currentCourses" },
  { label: "My Courses", url: "/manageCourses", also: "/createCourse" },
  { label: "Explore Courses", short: "Explore", url: "/exploreCourses" },
];

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lms-purple-500";

// The bar across the top of every page: the wordmark, the site pages and the profile.
// On small screens the pages move to a second row with shorter labels (it scrolls sideways only
// on the narrowest phones).
// Its height is mirrored by --nav-h in globals.css (data-nav-pages marks the second row).
const Navigation = () => {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const pathname = usePathname();
  const { user, loading, logout, refreshUser } = useAuth();
  const username = user?.username ?? "";
  const profilePicture = user?.profilePicture ?? null;
  // The session is not known yet (first load or refresh): show neither the pages nor the sign-in links.
  const checking = loading && !user;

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
              data-nav-pages
              className="no-scrollbar order-last -mx-2 flex w-[calc(100%+1rem)] overflow-x-auto md:order-none md:mx-0 md:w-auto md:self-stretch"
            >
              {PAGES.map(({ label, short, url, also }) => {
                const active = [url, also].some((p) => p && (pathname === p || pathname.startsWith(`${p}/`)));
                return (
                  <Link
                    key={url}
                    href={url}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex h-11 shrink-0 items-center whitespace-nowrap px-2 text-sm font-medium transition-colors md:h-full md:px-3 ${focusRing} focus-visible:-outline-offset-2 ${
                      active
                        ? "text-lms-black-600 after:absolute after:inset-x-2 after:bottom-0 md:after:inset-x-3 after:h-0.5 after:rounded-full after:bg-lms-purple-500"
                        : "text-lms-black-200 hover:text-lms-black-600"
                    }`}
                  >
                    {short ? (
                      <>
                        <span className="lg:hidden">{short}</span>
                        <span className="max-lg:hidden">{label}</span>
                      </>
                    ) : (
                      label
                    )}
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
        ) : checking ? (
          <>
            {/* A private page is most likely signed in: keep the row of pages it will show on small screens */}
            {isPrivatePath(pathname) && (
              <div aria-hidden="true" data-nav-pages data-testid="nav-pages-placeholder" className="order-last h-11 w-full md:hidden" />
            )}
            <span aria-hidden="true" data-testid="nav-avatar-placeholder" className="ml-auto flex h-10 items-center pl-1 pr-3">
              <span className="h-8 w-8 rounded-full bg-white ring-1 ring-lms-black-100/30" />
            </span>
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
          refreshUserProfile={refreshUser}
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
