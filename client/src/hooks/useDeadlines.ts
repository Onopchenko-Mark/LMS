import { useCallback, useEffect, useState } from "react";
import type { Deadline } from "@/schema/deadline.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";

// The caller's deadlines (null until the first load); course narrows them to one course, and a
// new version reloads them without clearing the current list. A superseded response is dropped.
// failed is set when the last request failed: a list loaded earlier is kept, so callers show the
// error only when there is no list; retry sends the request again.
const useDeadlines = (course?: string, days = 14, version = 0) => {
  const [deadlines, setDeadlines] = useState<Deadline[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    api
      .get<Deadline[]>("/deadlines", { params: { course, days } })
      .then(({ data }) => {
        if (ignore) return;
        setDeadlines(data);
        setFailed(false);
      })
      .catch((error) => {
        if (ignore) return;
        handleAxiosError(error);
        setFailed(true);
      });
    return () => {
      ignore = true;
    };
  }, [course, days, version, attempt]);

  const retry = useCallback(() => {
    setFailed(false);
    setAttempt((n) => n + 1);
  }, []);

  return { deadlines, failed, retry };
};

export default useDeadlines;
