export type Course = {
  _id: string;
  courseID: string;
  name: string;
  description?: string;
  type: string;
  instructor: { _id: string; username: string };
  students: [{ _id: string; username: string }];
  tas: [{ _id: string; username: string }];
  assignments: [{ _id: string; title: string }];
  posts: [{ _id: string; title: string }];
  createdAt: string;
  updatedAt: string;
};
