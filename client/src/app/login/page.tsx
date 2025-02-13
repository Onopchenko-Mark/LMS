"use client";

import { useState, FormEvent, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import toast from "react-hot-toast";
import LoadingSpinner from "@/components/LoadingSpinner";
import api from "@/utils/axiosInstance";

export default function LoginPage() {
  const { user, loading, login } = useAuth();

  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  // Redirect to currentCourses page if user is already logged in
  useEffect(() => {
    if (!loading && user) {
      router.push("/currentCourses");
      toast.success("You are already logged in!");
    }
  }, [loading, user, router, toast]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    const username = e.currentTarget.username.value,
      password = e.currentTarget.password.value,
      role = e.currentTarget.userRole.value;

    try {
      const response = await api.post("/signin", {
        username,
        password,
        role,
      });
      router.push("/currentCourses");
      login(response.data.username, response.data.email);
      toast.success("Login success!");
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.error || "An unexpected error occurred.";
      toast.error(errorMessage);
    }

    setSubmitting(false);
  };

  return submitting ? (
    <LoadingSpinner text="Signing you up!" />
  ) : (
    <form onSubmit={handleSubmit}>
      <label htmlFor="username">Username:</label>
      <input type="text" id="username" required />
      <label htmlFor="password">Password:</label>
      <input type="password" id="password" required />
      <select id="userRole" name="userRole">
        <option value="student">Student</option>
        <option value="ta">TA</option>
        <option value="instructor">Instructor</option>
      </select>
      <button type="submit">Log In</button>
    </form>
  );
}
