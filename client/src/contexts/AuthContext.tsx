import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Staff } from "@shared/schema";

interface User {
  id: string;
  username: string;
  staffId: string | null;
  isAdmin: boolean;
  role: string; // 'staff', 'manager', or 'admin'
}

interface AuthContextType {
  user: User | null;
  accessibleStaff: Staff[];
  isLoading: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accessibleStaff, setAccessibleStaff] = useState<Staff[]>([]);

  // Check if user is already logged in
  const { data, isLoading } = useQuery<{ user: User; accessibleStaff: Staff[] }>({
    queryKey: ["/api/auth/me"],
    retry: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  useEffect(() => {
    if (data?.user) {
      setUser(data.user);
      setAccessibleStaff(data.accessibleStaff || []);
    } else {
      setUser(null);
      setAccessibleStaff([]);
    }
  }, [data]);

  const loginMutation = useMutation({
    mutationFn: async ({ username, password }: { username: string; password: string }) => {
      const response = await apiRequest("POST", "/api/auth/login", { username, password });
      return response.json();
    },
    onSuccess: (data: { user: User; accessibleStaff?: Staff[] }) => {
      setUser(data.user);
      setAccessibleStaff(data.accessibleStaff || []);
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/auth/logout");
    },
    onSuccess: () => {
      setUser(null);
      setAccessibleStaff([]);
      queryClient.clear();
    },
  });

  const login = async (username: string, password: string) => {
    await loginMutation.mutateAsync({ username, password });
  };

  const logout = async () => {
    await logoutMutation.mutateAsync();
  };

  return (
    <AuthContext.Provider value={{ user, accessibleStaff, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
