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
  NotebookPen as NotesIcon,
} from "lucide-react";

export const INSTRUCTOR_COURSE_PAGES: Record<
  string,
  NavElementProps & {
    title: string;
    description: string;
  }
> = {
  details: {
    label: "Details",
    Icon: DetailsIcon,
    active: false,
    url: "/details",
    title: "Course Details",
    description: "Edit the course title, description, and other details",
  },
  modules: {
    label: "Modules",
    Icon: ModulesIcon,
    active: false,
    url: "/modules",
    title: "Course Modules",
    description: "Manage the modules in your course",
  },
  announcements: {
    label: "Announcements",
    Icon: AnnouncementsIcon,
    active: false,
    url: "/announcements",
    title: "Course Announcements",
    description: "Manage announcements for your course",
  },
  assignments: {
    label: "Assignments",
    Icon: AssignmentsIcon,
    active: false,
    url: "/assignments",
    title: "Course Assignments",
    description: "Manage the assignments for your course",
  },
  grades: {
    label: "Grades",
    Icon: GradesIcon,
    active: false,
    url: "/grades",
    title: "Gradebook",
    description: "Every student's marks and totals",
  },
  members: {
    label: "Members",
    Icon: MemberIcon,
    active: false,
    url: "/members",
    title: "Course Members",
    description: "Manage the members of your course",
  },
  notes: {
    label: "Notes",
    Icon: NotesIcon,
    active: false,
    url: "/notes",
    title: "Your Notes",
    description: "Private study notes for this course",
  },
} as const;
