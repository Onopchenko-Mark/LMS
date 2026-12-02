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
import GoogleButton from "@/components/Buttons/GoogleButton";
import useGoogleLogin from "@/hooks/useGoogleLogin";
import { hasIntent } from "@/utils/signInIntent";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/constants/demo";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  // state for smoother transition to the dashboard and no flickering
  const [redirecting, setRedirecting] = useState(false);
  // The Google callback sends every failure here as ?error=google.
  const [googleFailed, setGoogleFailed] = useState(false);

  const router = useRouter();
  const { user, loading, login } = useAuth();
  const google = useGoogleLogin();

  const signIn = async (email: string, password: string) => {
    try {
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

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    signIn(email, password);
  };

  useEffect(() => {
    setGoogleFailed(new URLSearchParams(window.location.search).get("error") === "google");
  }, []);

  // Redirect once: the user is set again when it is completed after sign-in, by which time
  // AuthProvider has already taken the pending intent.
  useEffect(() => {
    if (user && !loading && !redirecting) {
      setRedirecting(true);
      // AuthProvider carries on with a pending intent instead.
      if (!hasIntent()) router.replace("/dashboard");
    }
  }, [user, loading, redirecting, router]);

  // Wait for the Google check too, so the button does not pop in and shift the form.
  if (loading || redirecting || google === undefined) return <LoadingSpinner text="Loading..." />;

  return (
    <div className="w-full min-h-page grid place-content-center bg-lms-white gap-2">
      <Link
        href="/"
        className="text-sm text-lms-black-300 font-medium underline underline-offset-1"
      >
        {"< Home"}
      </Link>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col items-center justify-center h-full gap-12 w-[80vw] sm:w-80"
        data-testid="login-form"
      >
        <h3 className="w-full text-left">Welcome Back!</h3>
        {googleFailed && (
          <p role="alert" className="w-full text-sm text-red-600">
            Google sign-in did not work. Please try again or log in with your
            email and password.
          </p>
        )}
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
          {google && <GoogleButton />}
        </div>
      </form>
      <p className="text-sm text-lms-black-300">
        New here?{" "}
        <Link href="/signup" className="underline underline-offset-1">
          Create an account
        </Link>
      </p>
      {process.env.NEXT_PUBLIC_DEMO === "true" && (
        <section aria-label="Try the demo" className="flex flex-col gap-2 w-[80vw] sm:w-80">
          <h4 className="label-bold">Try the demo</h4>
          <div className="flex gap-2">
            {DEMO_ACCOUNTS.map(({ role, email }) => (
              <Button
                key={role}
                text={role}
                appearance="hollow"
                className="flex-1"
                onClick={() => signIn(email, DEMO_PASSWORD)}
              />
            ))}
          </div>
          <p className="text-sm text-lms-black-300">Demo data resets every night.</p>
        </section>
      )}
      <Link
        href="/privacy"
        className="justify-self-center w-fit text-sm text-lms-black-300 underline underline-offset-1"
      >
        Privacy policy
      </Link>
    </div>
  );
}
