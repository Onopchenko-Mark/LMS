"use client";
import { AxiosError } from "axios";
import toast from "react-hot-toast";

const handleAxiosError = (error: any) => {
  const message =
    error instanceof AxiosError
      ? error.response?.data?.message || error.message
      : "An unexpected error occurred.";
  toast.error(message);
};

export default handleAxiosError;
