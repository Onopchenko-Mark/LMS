import { User } from "./user";

// This all the info sent to the backend when creating a new course
export interface InitialCourseInfo {
  image: string;
  title: string;
  description: string;
  price: string;
  difficulty?: "Beginner" | "Intermediate" | "Advanced";
  timing?: {
    startDate?: string;
    endDate?: string;
  };
  prerequisites: string[];
}
// invitedStudents: string[];
// invitedInstructors: string[];

// This is what the course object looks like when it's fetched from the server
export interface Course extends InitialCourseInfo {
  _id: string;
  instructor: User;
  status: "Public" | "Private" | "Draft" | "Archived";
  students: User[];
  modules: CourseModule[];
  assignments: CourseAssignment[];
  announcements: CourseAnnouncement[];
  updatedAt: string;
}

export interface CourseModule {
  title: string;
  description: string;
  materials: [{ title: string; url: string }];
}

export interface CourseAssignment {
  title: string;
  description: string;
  dueDate: string;
  materials: [{ title: string; url: string }];
}

export interface CourseAnnouncement {
  title: string;
  description: string;
  createdAt: string;
  author: User;
}

// TODO: add course review to course object
export interface CourseReview {
  rating: number;
  review: string;
  reviewer: User;
}
