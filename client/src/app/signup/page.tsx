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
import { RoleOptions } from "@/constants/options";
import Select from "@/components/Inputs/Select";
import { AxiosError } from "axios";
import Link from "next/link";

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
      email = e.currentTarget.email.value,
      password = e.currentTarget.password.value,
      role = e.currentTarget.userRole.value;

    try {
      await api.post("/signup", {
        username,
        email,
        password,
        role,
      });
      toast.success("Sign up success!");
      router.push("/login");
    } catch (error) {
      const errorMessage =
        error instanceof AxiosError
          ? error.response?.data?.message || error.message
          : "An unexpected error occurred.";
      toast.error(errorMessage);
    }

    setSubmitting(false);
  };

  return submitting ? (
    <LoadingSpinner text="Signing you up!" />
  ) : (
    <div className="w-full h-screen grid place-content-center bg-lms-white gap-2">
      <Link
        href="/"
        className="text--sm text-lms-black-300 font-medium underline underline-offset-1"
      >
        {"< Home"}
      </Link>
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
          <Input
            type="text"
            name="email"
            label="Email"
            placeholder="Your Email"
            required
          />
          <PasswordInput name="password" label="Password" />

          <Select
            label="Role"
            id="userRole"
            name="userRole"
            options={RoleOptions}
          />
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
