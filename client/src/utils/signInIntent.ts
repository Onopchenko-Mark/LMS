// What a signed-out visitor was doing when they were sent to sign in: the private page they
// were on, or the course they tried to join. AuthProvider carries on with it once they are
// signed in. It is kept for this tab only, and dropped if they go back to the landing page instead.
export type SignInIntent = { path?: string; join?: string };

const KEY = "signInIntent";

// sessionStorage can be missing or throw (private mode, blocked storage): then nothing is remembered.
const read = (): SignInIntent => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
};

export const saveIntent = (intent: SignInIntent) => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...read(), ...intent }));
  } catch {}
};

export const clearIntent = () => {
  try {
    sessionStorage.removeItem(KEY);
  } catch {}
};

export const hasIntent = () => Object.keys(read()).length > 0;

export const takeIntent = () => {
  const intent = read();
  clearIntent();
  return intent;
};
