"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import { useAuth } from "@/contexts/AuthContext";
import TextInput from "@/components/Inputs/TextInput";
import PasswordInput from "@/components/Inputs/PasswordInput";
import Button from "@/components/Buttons/Button";
import Link from "next/link";

export default function SignupForm() {
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();
  const { loading, signup, user } = useAuth();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const username = e.currentTarget.username.value,
      email = e.currentTarget.email.value,
      password = e.currentTarget.password.value;

    setSubmitting(true);
    await signup(username, email, password);
    setSubmitting(false);
    toast.success("Account created successfully!");
  };

  useEffect(() => {
    if (user && !loading) router.replace("/currentCourses");
  }, [user, loading, router]);

  return loading ? (
    <LoadingSpinner text="Loading..." />
  ) : submitting ? (
    <LoadingSpinner text="Signing you up..." />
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
          <TextInput
            type="text"
            name="username"
            label="Username"
            placeholder="Your Username"
            required
          />
          <TextInput
            type="text"
            name="email"
            label="Email"
            placeholder="Your Email"
            required
          />
          <PasswordInput name="password" label="Password" />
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
