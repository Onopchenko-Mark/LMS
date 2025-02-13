"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import LoadingSpinner from "@/components/LoadingSpinner";
import api from "@/utils/axiosInstance";
import { useAuth } from "@/contexts/AuthContext";

export default function SignupForm() {
  const { loading, user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  // Redirect to currentCourses page if user is already logged in
  if (!loading && user) {
    router.push("/currentCourses");
    toast.success("You are already logged in!");
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    const username = e.currentTarget.username.value,
      password = e.currentTarget.password.value,
      role = e.currentTarget.userRole.value;

    try {
      await api.post("/signup", {
        username,
        password,
        role,
      });
      toast.success("Sign up success!");
      router.push("/login");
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
      <input type="text" id="username" name="username" required />

      <label htmlFor="password">Password:</label>
      <input type="password" id="password" name="password" required />

      <label htmlFor="userRole">Role:</label>
      <select id="userRole" name="userRole">
        <option value="student">Student</option>
        <option value="ta">TA</option>
        <option value="instructor">Instructor</option>
      </select>

      <button type="submit">Sign Up</button>
    </form>
  );
}
