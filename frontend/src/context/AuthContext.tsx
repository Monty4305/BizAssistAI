import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { adminApi } from "../services/api";
import { TOKEN_STORAGE_KEY } from "../services/apiClient";
import type { AdminUser } from "../types";

interface AuthContextValue {
  admin: AdminUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadProfile = useCallback(async () => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      setAdmin(null);
      setIsLoading(false);
      return;
    }
    try {
      const profile = await adminApi.getMe();
      setAdmin(profile);
    } catch {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      setAdmin(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const login = async (email: string, password: string) => {
    const data = await adminApi.login(email, password);
    localStorage.setItem(TOKEN_STORAGE_KEY, data.access_token);
    setAdmin(data.admin);
  };

  const logout = async () => {
    try {
      if (localStorage.getItem(TOKEN_STORAGE_KEY)) {
        await adminApi.logout();
      }
    } catch {
      // Ignore network errors during local logout
    } finally {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      setAdmin(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        admin,
        isAuthenticated: Boolean(admin),
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
