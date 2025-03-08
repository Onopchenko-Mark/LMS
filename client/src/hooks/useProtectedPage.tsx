import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import LoadingSpinner from "@/components/layouts/LoadingSpinner";

const useProtectedPage = (redirectUnauthorized = "/login") => {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) return void router.replace(redirectUnauthorized);
  }, [user, loading, router, redirectUnauthorized]);

  return loading ? <LoadingSpinner text="Authorizing..." /> : null;
};

export default useProtectedPage;
