import { NavElementProps } from "@/components/layouts/Nav/NavElement";
import {
  BookText as ModulesIcon,
  Bird as AnnouncementsIcon,
  ClipboardList as AssignmentIcon,
  FileText as DocumentIcon,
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
  classwork: {
    label: "Classwork",
    Icon: AssignmentIcon,
    active: false,
    url: "/classwork",
  },
  document: {
    label: "Document",
    Icon: DocumentIcon,
    active: false,
    url: "/TextEditor",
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
    description: "Add, edit, and reorder the modules in your course",
  },
  announcements: {
    title: "Course Announcements",
    description: "Create and manage announcements for your course",
  },
  classwork: {
    title: "Course Classwork",
    description: "Create and manage assignments and quizzes for your course",
  },
  document: {
    title: "Course Document",
    description: "Manage the documents of your course",
  },
};
