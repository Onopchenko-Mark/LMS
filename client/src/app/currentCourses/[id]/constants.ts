import { NavElementProps } from "@/components/layouts/Nav/NavElement";
import {
  BookText as ModulesIcon,
  Bird as AnnouncementsIcon,
  ClipboardList as AssignmentIcon,
  GraduationCap as GradesIcon,
} from "lucide-react";

export const CoursePages: Record<string, NavElementProps> = {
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
    Icon: AssignmentIcon,
    active: false,
    url: "/assignments",
  },
  grades: {
    label: "Grades",
    Icon: GradesIcon,
    active: false,
    url: "/grades",
  },
} as const;
