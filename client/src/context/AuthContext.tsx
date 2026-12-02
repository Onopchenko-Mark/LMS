"use client";
import { User } from "@/schema/user.types";
import api, { setOnSignedOut } from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { clearIntent, saveIntent, takeIntent } from "@/utils/signInIntent";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import toast from "react-hot-toast";
import { usePathname } from "next/navigation";

type AuthContextType = {
  user: User | null;
  loading: boolean;
  // Resolves true once the account exists; errors are toasted here.
  signup: (username: string, email: string, password: string) => Promise<boolean>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

// Pages that work signed out: a missing session there is not an error.
const PUBLIC_PATHS = ["/", "/login", "/signup", "/privacy"];

const AuthContext = createContext<AuthContextType | null>(null);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const signup = async (username: string, email: string, password: string) => {
    setLoading(true);
    try {
      const response = await api.post("/signup", {
        username,
        email,
        password,
      });
      setUser({ ...response.data });
      return true;
    } catch (error) {
      handleAxiosError(error);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const response = await api.post("/signin", {
        email,
        password,
      });
      setUser({ ...response.data });
      toast.success("Login successful!");
    } catch (error) {
      handleAxiosError(error);
    }
    setLoading(false);
  };

  const logout = async () => {
    setLoading(true);
    try {
      // A JSON body: the server refuses sign-out without one (no cross-site form can send it).
      await api.post("/signout", {});
      setUser(null);
      toast.success("Logout success!");
      router.push("/login");
    } catch (error) {
      handleAxiosError(error);
    }
    setLoading(false);
  };

  // Sends a visitor without a session to log in, remembering the private page they were on.
  const toLogin = useCallback(() => {
    if (!PUBLIC_PATHS.includes(pathname)) saveIntent({ path: pathname + window.location.search });
    router.push("/login");
  }, [pathname, router]);

  // Check if the user is logged in on the server on page refresh
  const checkSession = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/session");
      setUser(response.data.user);
      /* eslint-disable @typescript-eslint/no-explicit-any */
    } catch (error: any) {
      if (PUBLIC_PATHS.includes(pathname)) {
        // Going back to the landing page gives up on what was pending.
        if (pathname === "/") clearIntent();
      }
      // If session fails then send back to login page
      else if (error.response && error.response.status === 401) toLogin();
      else handleAxiosError(error); // For other errors

      setUser(null); // Clear user state in case of error
    }
    setLoading(false);
  }, [pathname, toLogin]);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  // A request refused for lack of a session (never signed in, or it expired)
  useEffect(() => {
    setOnSignedOut(() => {
      setUser(null);
      toLogin();
    });
  }, [toLogin]);

  // Once signed in (form, signup or Google), carry on with what sent the visitor to sign in.
  useEffect(() => {
    if (!user || loading) return;
    const { path, join } = takeIntent();
    if (join)
      api
        .post(`courses/${join}/join`)
        .catch(handleAxiosError)
        .finally(() => router.replace("/currentCourses"));
    else if (path) router.replace(path);
  }, [user, loading, router]);

  return (
    <AuthContext.Provider value={{ user, signup, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
