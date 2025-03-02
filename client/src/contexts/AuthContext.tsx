"use client";
import { User } from "@/schema/user";
import api from "@/utils/axiosInstance";
import handleAxiosError from "@/utils/handleAxiosError";
import { AxiosError } from "axios";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import toast from "react-hot-toast";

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
      } catch (error) {
        setUser(null);
        handleAxiosError(error);
      }
      setLoading(false);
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
