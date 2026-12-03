import { useCallback, useEffect, useState } from "react";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";

// GET path once it is known (null: not yet). data is null while loading, so a new path or a retry
// shows the loading state rather than the previous result; a superseded response is dropped.
// failed is set when the request failed (the error is toasted); retry sends it again.
export default function useFetch<T>(path: string | null) {
  const [attempt, setAttempt] = useState(0);
  const key = path && `${attempt} ${path}`;
  const [result, setResult] = useState<{ key: string; data?: T; failed?: boolean } | null>(null);

  useEffect(() => {
    if (!path || !key) return;
    let ignore = false;
    api
      .get<T>(path)
      .then(({ data }) => !ignore && setResult({ key, data }))
      .catch((error) => {
        if (ignore) return;
        handleAxiosError(error);
        setResult({ key, failed: true });
      });
    return () => {
      ignore = true;
    };
  }, [path, key]);

  const current = result?.key === key ? result : null;
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { data: current?.data ?? null, failed: !!current?.failed, retry };
}
