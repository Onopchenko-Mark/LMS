// src/app/manageCourses/[id]/constants.tsx
import { NavElementProps } from "@/components/layouts/Nav/NavElement";
import {
  Info as DetailsIcon,
  BookText as ModulesIcon,
  Bird as AnnouncementsIcon,
  ClipboardList as AssignmentsIcon,
  GraduationCap as GradesIcon,
  // FlaskConical as ExercisesIcon,
  PersonStanding as MemberIcon,
} from "lucide-react";

export const INSTRUCTOR_COURSE_PAGES: Record<string, NavElementProps> = {
  details: {
    label: "Details",
    Icon: DetailsIcon,
    active: false,
    url: "/details",
  },
  modules: {
    label: "Modules",
    Icon: ModulesIcon,
    active: false,
    url: "/modules",
  },
  announcements: {
    label: "Announcements",
    Icon: AnnouncementsIcon,
    active: false,
    url: "/announcements",
  },
  assignments: {
    label: "Assignments",
    Icon: AssignmentsIcon,
    active: false,
    url: "/assignments",
  },
  grades: {
    label: "Grades",
    Icon: GradesIcon,
    active: false,
    url: "/grades",
  },
  members: {
    label: "Members",
    Icon: MemberIcon,
    active: false,
    url: "/members",
  },
} as const;
