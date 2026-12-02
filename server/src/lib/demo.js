import { UserModel, USER_STAFF } from "../../models/userSchema.js";

// The user fields course staff see. Demo accounts share a public password, so as staff they
// see members' names only, never their emails.
export const staffUserSelect = async (viewerId) =>
  viewerId && (await UserModel.exists({ _id: viewerId, demo: true })) ? "username" : USER_STAFF;
