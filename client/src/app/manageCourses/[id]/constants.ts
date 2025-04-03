// src/app/manageCourses/[id]/constants.tsx
import { NavElementProps } from "@/components/layouts/Nav/NavElement";
import {
  Info as DetailsIcon,
  BookText as ModulesIcon,
  Bird as AnnouncementsIcon,
  ClipboardList as AssignmentIcon,
  PersonStanding as MemberIcon,
} from "lucide-react";

export const CoursePages: Record<string, NavElementProps> = {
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
    Icon: AssignmentIcon,
    active: false,
    url: "/assignments",
  },
  members: {
    label: "Members",
    Icon: MemberIcon,
    active: false,
    url: "/members",
  },
} as const;

// Specifies the title and description for each course page
type PageInfo = {
  title: string;
  description: string;
};

export const pageToInfo: Record<keyof typeof CoursePages, PageInfo> = {
  details: {
    title: "Course Details",
    description: "Edit the course title, description, and other details",
  },
  modules: {
    title: "Course Modules",
    description: "Add, edit, and reorder the modules in your course",
  },
  announcements: {
    title: "Course Announcements",
    description: "Create and manage announcements for your course",
  },
  assignments: {
    title: "Course Assignments",
    description: "Create and manage assignments for your course",
  },
  members: {
    title: "Course Members",
    description: "Manage the members of your course",
  },
  // document: {
  //   title: "Course Document",
  //   description: "Manage the documents of your course",
  // },
};
