"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import Button from "@/components/Buttons/Button";
import Link from "next/link";
import Input from "@/components/Inputs/Input";
import handleAxiosError from "@/utils/handleAxiosError";
import toast from "react-hot-toast";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // state for smoother transition to the dashboard and no flickering
  const [redirecting, setRedirecting] = useState(false);

  const router = useRouter();
  const { user, loading, login } = useAuth();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    try {
      e.preventDefault();

      if (loading || redirecting) return;

      await login(email, password);

      if (user) {
        setRedirecting(true);
        toast.success("Login successful!");
      }
    } catch (error) {
      handleAxiosError(error);
    }
  };

  useEffect(() => {
    if (user && !loading) {
      setRedirecting(true);
      router.replace("/currentCourses");
    }
  }, [user, loading, router]);

  if (loading || redirecting) return <LoadingSpinner text="Loading..." />;

  return (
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
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <Input
            type="password"
            name="password"
            label="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-4 w-full">
          <Button
            type="submit"
            className="w-full label-bold"
            text={"Log In"}
            appearance={"normal"}
          />
        </div>
      </form>
    </div>
  );
}
