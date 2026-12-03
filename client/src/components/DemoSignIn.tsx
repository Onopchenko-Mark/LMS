"use client";
import Button from "@/components/Buttons/Button";
import { useAuth } from "@/context/AuthContext";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, isDemo } from "@/constants/demo";

type DemoSignInProps = {
  className?: string;
  appearance?: "normal" | "hollow";
};

// "Try the demo": one button per shared demo account. The page it is on sends the user on
// once signed in. Renders nothing unless the build is a demo (NEXT_PUBLIC_DEMO=true).
const DemoSignIn = ({ className = "", appearance = "hollow" }: DemoSignInProps) => {
  const { loading, login } = useAuth();
  if (!isDemo()) return null;

  return (
    <section aria-label="Try the demo" className={`flex flex-col gap-2 ${className}`}>
      <h2 className="label-bold">Try the demo</h2>
      <div className="flex w-full gap-2">
        {DEMO_ACCOUNTS.map(({ role, email }) => (
          <Button
            key={role}
            text={role}
            appearance={appearance}
            className="flex-1"
            onClick={() => !loading && login(email, DEMO_PASSWORD)}
          />
        ))}
      </div>
      <p className="text-sm text-lms-black-300">Demo data resets every night.</p>
    </section>
  );
};

export default DemoSignIn;
