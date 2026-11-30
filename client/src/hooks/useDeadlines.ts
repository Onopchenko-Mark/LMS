import { useEffect, useState } from "react";
import type { Deadline } from "@/schema/deadline.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";

// The caller's deadlines (null until the first load); course narrows them to one course, and a
// new version reloads them without clearing the current list. A superseded response is dropped.
const useDeadlines = (course?: string, days = 14, version = 0) => {
  const [deadlines, setDeadlines] = useState<Deadline[] | null>(null);

  useEffect(() => {
    let ignore = false;
    api
      .get<Deadline[]>("/deadlines", { params: { course, days } })
      .then(({ data }) => !ignore && setDeadlines(data))
      .catch((error) => {
        if (ignore) return;
        handleAxiosError(error);
        setDeadlines([]);
      });
    return () => {
      ignore = true;
    };
  }, [course, days, version]);

  return deadlines;
};

export default useDeadlines;
