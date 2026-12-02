import File from "./file.types";
import { User } from "./user.types";

export interface FeedbackComment {
  _id: string;
  comment: string;
  date: string;
}

// A submission as the server sends it. Staff lists populate the student; otherwise it is an id.
export default interface Grade {
  _id: string;
  student: string | (Pick<User, "_id" | "username"> & { email?: string }); // no email for demo viewers
  assignment: string;
  mark: number; // -1 until graded
  late: boolean;
  submissionDate: string;
  submissionComments: string;
  feedbackComments: FeedbackComment[];
  submissionFiles: File[];
  feedbackFiles: File[];
  feedbackDate: string;
}

type Feedback = "mark" | "feedbackComments" | "feedbackFiles" | "feedbackDate";
// The student's own submission: locked once graded; until the assignment is released the server
// leaves out the mark and feedback.
export type OwnSubmission = Omit<Grade, Feedback> & Partial<Pick<Grade, Feedback>> & { locked: boolean };
