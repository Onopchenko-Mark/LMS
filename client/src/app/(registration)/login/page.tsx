"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import Button from "@/components/Buttons/Button";
import Link from "next/link";
import Input from "@/components/Inputs/Input";

export default function LoginPage() {
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();
  const { user, loading, login } = useAuth();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const email =
      form.querySelector<HTMLInputElement>('input[name="email"]')?.value || "";
    const password =
      form.querySelector<HTMLInputElement>('input[name="password"]')?.value ||
      "";

    setSubmitting(true);
    await login(email, password);
    setSubmitting(false);
  };

  useEffect(() => {
    if (user && !loading) router.replace("/currentCourses");
  }, [user, loading, router]);

  return loading ? (
    <LoadingSpinner text="Loading..." />
  ) : submitting ? (
    <LoadingSpinner text="Logging you in..." />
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
        data-testid="login-form"
      >
        <h3 className="w-full text-left">Welcome Back!</h3>
        <div className="flex flex-col gap-6 w-full">
          <Input
            type="text"
            name="email"
            label="Email"
            placeholder="Your Email"
            required
          />

          <div className="flex flex-col gap-1 w-full">
            <Input type="password" name="password" label="Password" />
            <div className="label-sm text-lms-black-100 font-medium w-full text-right cursor-pointer underline underline-offset-1">
              Forgot Password?
            </div>
          </div>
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
