import { Announcement } from "./announcement.types";
import { Assignment } from "./assignment.types";
import { Module } from "./module.types";
import { User } from "./user.types";

// Course object sent to the backend when creating a new course
export interface InitialCourseInfo {
  image: string;
  title: string;
  description: string;
  price: string;
  difficulty?: "Beginner" | "Intermediate" | "Advanced";
  //timing?: {
  startDate?: string;
  endDate?: string;
  //};
  prerequisites: string[];
  visibility: "Public" | "Private";
}
// invitedStudents: string[];
// invitedInstructors: string[];

// This is what the course object looks like when it's fetched from the server
export interface Course extends Omit<InitialCourseInfo, "visibility"> {
  _id: string;
  instructor: User;
  students: User[];
  modules: Module[];
  assignments: Assignment[];
  announcements: Announcement[];
  updatedAt: string;
  // Additional visibility options are available for the instructor
  visibility: "Draft" | "Archived" | "Public" | "Private";
}

// TODO: add course review to course object
export interface CourseReview {
  rating: number;
  review: string;
  reviewer: User;
}
