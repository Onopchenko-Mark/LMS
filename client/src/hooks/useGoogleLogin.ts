import { useEffect, useState } from "react";
import api from "@/utils/axiosInstance";

// The server's answer, kept for this page load so moving between /login and /signup does not
// wait for it again. A failure is not kept, so the next page asks again.
let answer: boolean | undefined;
export const resetGoogleLoginCache = () => {
  answer = undefined;
};

// Whether the server offers Google sign-in: undefined until it answers, false on any error or
// timeout (the button is optional, so a failure just hides it).
const useGoogleLogin = () => {
  const [google, setGoogle] = useState(answer);

  useEffect(() => {
    if (answer !== undefined) return;
    let ignore = false;
    api
      .get<{ google: boolean }>("/auth/providers", { timeout: 5000 })
      .then(({ data }) => {
        answer = data.google === true;
        if (!ignore) setGoogle(answer);
      })
      .catch(() => !ignore && setGoogle(false));
    return () => {
      ignore = true;
    };
  }, []);

  return google;
};

export default useGoogleLogin;
