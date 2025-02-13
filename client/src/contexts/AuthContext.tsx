"use client";
import api from "@/utils/axiosInstance";
import { AxiosError } from "axios";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";

type User = {
  username: string;
  email: string;
};

type AuthContextType = {
  user: User | null;
  loading: boolean;
  login: (username: string, email: string) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: () => {},
  logout: () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const login = (username: string, email: string) => {
    setUser({ username, email });
    toast.success("Login success!");
    router.push("/currentCourses");
  };

  const logout = async () => {
    try {
      setLoading(true);
      await api.get("/signout");
      setUser(null);
      toast.success("Logout success!");
      router.push("/login");
    } catch (error) {
      const errorMessage =
        error instanceof AxiosError
          ? error.response?.data
          : "An unexpected error occurred.";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Check if the user is logged in on the server on page refresh
  useEffect(() => {
    async function checkSession() {
      try {
        setLoading(true);
        const response = await api.get("/session");
        setUser(response.data.user);
      } catch (error) {
        setUser(null);
        const errorMessage =
          error instanceof AxiosError
            ? error.response?.data
            : "An unexpected error occurred.";
        toast.error(errorMessage);
      } finally {
        setLoading(false);
      }
    }
    checkSession();
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
