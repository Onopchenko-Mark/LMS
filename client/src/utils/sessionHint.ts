// A hint that this browser had a session when AuthProvider last checked. The landing page uses it
// to hide its signed-out content before the check answers. It grants nothing: GET /session decides.
const KEY = "lms.sessionHint";
// Same lifetime as the session cookie (server/src/config/session.js, maxAge one day).
const MAX_AGE = 24 * 60 * 60 * 1000;

// localStorage can be missing or throw (private mode, blocked storage): then there is no hint.
export const writeSessionHint = (signedIn: boolean) => {
  try {
    if (signedIn) localStorage.setItem(KEY, String(Date.now()));
    else localStorage.removeItem(KEY);
  } catch {}
  if (!signedIn) delete document.documentElement.dataset.session;
};

// Inlined in <head> by the root layout and run before first paint: plain ES5, no imports.
export const SESSION_HINT_SCRIPT = `try{var t=+localStorage.getItem("${KEY}");if(t&&Date.now()-t<${MAX_AGE})document.documentElement.dataset.session="1"}catch(e){}`;
