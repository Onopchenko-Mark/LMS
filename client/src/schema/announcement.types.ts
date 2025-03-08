import { User } from "./user.types";

export interface Announcement {
  title: string;
  description: string;
  createdAt: string;
  author: User;
}
