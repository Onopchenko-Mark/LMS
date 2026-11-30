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

// Specifies the title and description for each course page
type PageInfo = {
  title: string;
  description: string;
};

export const pageToInfo: Record<keyof typeof CoursePages, PageInfo> = {
  modules: {
    title: "Course Modules",
    description: "Go through the modules in your course",
  },
  announcements: {
    title: "Course Announcements",
    description: "Go through the announcements for your course",
  },
  assignments: {
    title: "Course Assignments",
    description: "Go through the assignments for your course",
  },
  grades: {
    title: "Your Grades",
    description: "Your released marks and totals",
  },
  // document: {
  //   title: "Course Document",
  //   description: "Manage the documents of your course",
  // },
};
