import { Announcement } from "./announcement.types";
import { Assignment } from "./assignment.types";
import { Module } from "./module.types";
import { User } from "./user.types";

// This all the info sent to the backend when creating a new course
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
  visibility: "Public" | "Private" | "Draft" | "Archived";
}
// invitedStudents: string[];
// invitedInstructors: string[];

// This is what the course object looks like when it's fetched from the server
export interface Course extends InitialCourseInfo {
  _id: string;
  instructor: User;
  students: User[];
  modules: Module[];
  assignments: Assignment[];
  announcements: Announcement[];
  updatedAt: string;
}

// TODO: add course review to course object
export interface CourseReview {
  rating: number;
  review: string;
  reviewer: User;
}
