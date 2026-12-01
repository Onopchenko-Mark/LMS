// The shared demo accounts (server/scripts/demo.js). Public by design: anyone may sign in with
// them, they cannot change their sign-in details and their data is reset every night.
export const DEMO_PASSWORD = "coursenest-demo";
export const DEMO_ACCOUNTS = [
  { role: "Instructor", email: "instructor@demo.coursenest.dev" },
  { role: "Student", email: "student@demo.coursenest.dev" },
];
