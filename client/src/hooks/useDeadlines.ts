import { useCallback, useEffect, useState } from "react";
import type { Deadline, ToGrade } from "@/schema/deadline.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";

// GET path (null until the first load); a new version reloads it without clearing the current
// data, and a superseded response is dropped. failed is set when the last request failed: data
// loaded earlier is kept, so callers show the error only when there is none; retry sends the
// request again.
function useGet<T>(path: string, params: { course?: string; days?: number }, version: number) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { course, days } = params;

  useEffect(() => {
    let ignore = false;
    api
      .get<T>(path, { params: { course, days } })
      .then(({ data }) => {
        if (ignore) return;
        setData(data);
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
  }, [path, course, days, version, attempt]);

  const retry = useCallback(() => {
    setFailed(false);
    setAttempt((n) => n + 1);
  }, []);

  return { data, failed, retry };
}

// The caller's deadlines; course narrows them to one course.
const useDeadlines = (course?: string, days = 14, version = 0) => {
  const { data, failed, retry } = useGet<Deadline[]>("/deadlines", { course, days }, version);
  return { deadlines: data, failed, retry };
};

// The submissions waiting for a mark in the courses the caller teaches or assists in.
export const useToGrade = () => {
  const { data, failed, retry } = useGet<ToGrade[]>("/deadlines/to-grade", {}, 0);
  return { toGrade: data, failed, retry };
};

export default useDeadlines;
