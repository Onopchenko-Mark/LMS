export type User = {
  username: string;
  email?: string; // omitted in member lists sent to demo viewers
  about: string;
  _id: string;
  profilePicture?: string | null;
  demo?: boolean; // the signed-in user only: a shared demo account
};
