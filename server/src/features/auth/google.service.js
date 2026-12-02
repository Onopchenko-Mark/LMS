import { OAuth2Client } from "google-auth-library";
import { UserModel } from "../../../models/userSchema.js";

// Read per request so the button and routes follow the environment (tests toggle it).
export const googleEnabled = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

const client = () =>
  new OAuth2Client({
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    redirectUri: `${process.env.SERVER_PUBLIC_URL || `http://localhost:${process.env.SERVER_PORT}`}/api/auth/google/callback`,
  });

// The only network calls; tests replace verifyCode so no request leaves the process.
export const google = {
  authUrl: (state, nonce) => client().generateAuthUrl({ scope: ["openid", "email", "profile"], state, nonce }),
  // Exchanges the code and returns the ID token payload, checked for signature, expiry and audience.
  async verifyCode(code) {
    const oauth = client();
    const { tokens } = await oauth.getToken(code);
    const ticket = await oauth.verifyIdToken({ idToken: tokens.id_token, audience: process.env.GOOGLE_CLIENT_ID });
    return ticket.getPayload();
  },
};

// The email local part, with a number appended until no user has it.
async function freeUsername(email) {
  const base = email.split("@")[0].slice(0, 40);
  let name = base;
  for (let n = 1; await UserModel.exists({ username: name }); n++) name = `${base}${n}`;
  return name;
}

// By Google id, else link the account with that (verified) email, else a new password-less user.
// Linking proves the email, so it drops any password set by whoever registered it unverified.
// Shared demo accounts never link (their password is public and must keep working).
export async function googleUser({ sub, email }) {
  email = email.toLowerCase();
  const user = await UserModel.findOne({ googleId: sub });
  if (user) return { user };
  const linked = await UserModel.findOneAndUpdate(
    { email, googleId: { $exists: false }, demo: { $ne: true } },
    { $set: { googleId: sub }, $unset: { hash: 1 } },
    { new: true },
  );
  if (linked) return { user: linked, linked: true };
  // freeUsername can lose a race with another new user; the unique index catches it, so pick again.
  for (let attempt = 1; ; attempt++) {
    try {
      return { user: await UserModel.create({ googleId: sub, email, username: await freeUsername(email) }) };
    } catch (err) {
      if (err.code !== 11000 || !err.keyPattern?.username || attempt >= 3) throw err;
    }
  }
}
