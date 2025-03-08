"use client";
import { User } from "@/schema/user.types";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { usePathname } from "next/navigation";

type AuthContextType = {
  user: User | null;
  loading: boolean;
  signup: (username: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signup: async () => {},
  login: async () => {},
  logout: () => {},
});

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
      toast.success("Sign up success!");
      router.push("/login");
    } catch (error) {
      handleAxiosError(error);
    }
    setLoading(false);
  };

  const login = async (email: string, password: string) => {
    setLoading(true);
    try {
      const response = await api.post("/signin", {
        email,
        password,
      });
      setUser({ ...response.data });
      toast.success("Login success!");
      router.push("/currentCourses");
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
  useEffect(() => {
    async function checkSession() {
      setLoading(true);
      try {
        const response = await api.get("/session");
        setUser(response.data.user);
      } catch (error: any) {
        // If session fails then send back to login page
        if (error.response && error.response.status === 500) {
          console.error(
            "500 error during session check, redirecting to /login"
          );
          setUser(null); // Clear user state in case of error
          router.push("/login");
        } else {
          setUser(null);
          handleAxiosError(error); // For other errors
        }
      }
      setLoading(false);
    }
    const excludedPaths = ["/", "/login", "/signup"];

    if (!excludedPaths.includes(pathname)) {
      checkSession();
    } else {
      setLoading(false);
    }
  }, [pathname, router]);

  return (
    <AuthContext.Provider value={{ user, signup, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
