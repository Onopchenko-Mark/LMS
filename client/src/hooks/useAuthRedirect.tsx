import LoadingSpinner from "@/components/LoadingSpinner";
import { User } from "@/schema/user";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import toast from "react-hot-toast";

type useAuthRedirectProps = {
  user: User | null;
  loading: boolean;
  redirectUnauthorized?: string;
  redirectAuthorized?: string;
  message?: string;
};

const useAuthRedirect = ({
  user,
  loading,
  redirectUnauthorized = "/login",
  redirectAuthorized,
  message = "You must be logged in to view this page",
}: useAuthRedirectProps) => {
  const router = useRouter();
  useEffect(() => {
    if (!loading && !user) {
      toast.error(message);
      router.replace(redirectUnauthorized);
    }

    if (!loading && user && redirectAuthorized) {
      router.replace(redirectAuthorized);
    }
  }, [router, loading, user]);

  if (loading) return <LoadingSpinner text="Loading..." />;

  return null;
};

export default useAuthRedirect;
