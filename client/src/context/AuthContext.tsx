"use client";
import { User } from "@/schema/user.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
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
      await api.get("/signout");
      setUser(null);
      toast.success("Logout success!");
      router.push("/login");
    } catch (error) {
      handleAxiosError(error);
    }
    setLoading(false);
  };

  // Check if the user is logged in on the server on page refresh
  const checkSession = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/session");
      setUser(response.data.user);
      /* eslint-disable @typescript-eslint/no-explicit-any */
    } catch (error: any) {
      if (["/", "/login", "/signup"].includes(pathname)) setUser(null);
      // If session fails then send back to login page
      else if (error.response && error.response.status === 401) {
        // toast.error("Your login status expired. Please log in again.");
        console.log("401 error during session check, redirecting to /login");
        router.push("/login");
      } else handleAxiosError(error); // For other errors

      setUser(null); // Clear user state in case of error
    }
    setLoading(false);
  }, [pathname, router]);

  useEffect(() => {
    checkSession();
  }, [checkSession]);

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
