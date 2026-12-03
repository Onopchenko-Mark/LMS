import { UserModel, USER_STAFF } from "../../models/userSchema.js";

// Whether the user is one of the shared demo accounts (scripts/demo.js).
export const isDemo = async (userId) => Boolean(userId && (await UserModel.exists({ _id: userId, demo: true })));

// The user fields course staff see. Demo accounts share a public password, so as staff they
// see members' names only, never their emails.
export const staffUserSelect = async (viewerId) => ((await isDemo(viewerId)) ? "username" : USER_STAFF);
