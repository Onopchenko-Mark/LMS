"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import LoadingSpinner from "@/components/LoadingSpinner";
import api from "@/utils/axiosInstance";
import { useAuth } from "@/contexts/AuthContext";
import Input from "@/components/Inputs/Input";
import PasswordInput from "@/components/Inputs/PasswordInput";
import Button from "@/components/Buttons/Button";

export default function SignupForm() {
  const router = useRouter();
  const { loading, user } = useAuth();
  const [submitting, setSubmitting] = useState(false);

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
    } catch (error) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : "An unexpected error occurred.";
      toast.error(errorMessage);
    }

    setSubmitting(false);
  };

  return submitting ? (
    <LoadingSpinner text="Signing you up!" />
  ) : (
    <div className="w-full h-screen grid place-content-center bg-lms-white">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col items-center justify-center h-full gap-12 w-[20vw]"
      >
        <h3 className="w-full text-left">Create account</h3>
        <div className="flex flex-col gap-6 w-full">
          <Input
            type="text"
            name="username"
            label="Username"
            placeholder="Your Username"
            required
          />
          <PasswordInput name="password" label="Password" />

          <div>
            <label htmlFor="userRole">Role:</label>
            <select id="userRole" name="userRole">
              <option value="student">Student</option>
              <option value="ta">TA</option>
              <option value="instructor">Instructor</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-4 w-full">
          <Button
            type="submit"
            className="w-full label-bold"
            text={"Sign Up"}
            appearanceType={"normal"}
          />
          <Button
            type="submit"
            className="w-full"
            text={"Continue with Google"}
            appearanceType={"hollow"}
          />
        </div>
      </form>
    </div>
  );
}
