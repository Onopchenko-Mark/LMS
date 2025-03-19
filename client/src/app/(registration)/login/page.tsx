"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";
import Button from "@/components/Buttons/Button";
import Link from "next/link";
import Input from "@/components/Inputs/Input";
import toast from "react-hot-toast";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // state for smoother transition to the dashboard and no flickering
  const [redirecting, setRedirecting] = useState(false);

  const router = useRouter();
  const { user, loading, login } = useAuth();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (loading || redirecting) return;

    await login(email, password);

    if (user) setRedirecting(true);
    toast.success("Login successful!");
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

          <div className="flex flex-col gap-1 w-full">
            <Input
              type="password"
              name="password"
              label="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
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
