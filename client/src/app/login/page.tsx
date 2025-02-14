"use client";

import { useState, FormEvent, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import toast from "react-hot-toast";
import LoadingSpinner from "@/components/LoadingSpinner";
import api from "@/utils/axiosInstance";
import Button from "@/components/Buttons/Button";
import PasswordInput from "@/components/Inputs/PasswordInput";
import Input from "@/components/Inputs/Input";
import Select from "@/components/Inputs/Select";
import { RoleOptions } from "@/constants/options";
import { AxiosError } from "axios";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, login } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  // Redirect to currentCourses page if user is already logged in
  useEffect(() => {
    if (!loading && user) {
      router.push("/currentCourses");
    }
  }, [loading, user, router]);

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
      login(response.data.username, response.data.email);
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
        <h3 className="w-full text-left">Welcome Back!</h3>
        <div className="flex flex-col gap-6 w-full">
          <Input
            type="text"
            name="username"
            label="Username"
            placeholder="Your Username"
            required
          />

          <div className="flex flex-col gap-1 w-full">
            <PasswordInput name="password" label="Password" />
            <div className="label-sm text-lms-black-100 font-medium w-full text-right cursor-pointer underline underline-offset-1">
              Forgot Password?
            </div>
          </div>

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
            text={"Log In"}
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
