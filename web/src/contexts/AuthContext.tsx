"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { logoutSession, requestOtp, USE_HTTPONLY, verifyOtp } from "@/lib/api";

const TOKEN_KEY = "kongoimmo_token";
const USER_KEY = "kongoimmo_user";

function readStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  const storage = USE_HTTPONLY ? sessionStorage : localStorage;
  return storage.getItem(TOKEN_KEY);
}

function writeStoredToken(token: string | null) {
  if (typeof window === "undefined") return;
  const storage = USE_HTTPONLY ? sessionStorage : localStorage;
  if (token) storage.setItem(TOKEN_KEY, token);
  else storage.removeItem(TOKEN_KEY);
}

export interface AuthUser {
  id: string;
  phone: string;
  role: string;
}

interface AuthContextValue {
  token: string | null;
  user: AuthUser | null;
  loading: boolean;
  login: (phone: string, code: string) => Promise<AuthUser>;
  requestOtpCode: (phone: string) => Promise<string | undefined>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedToken = readStoredToken();
    const storedUser = localStorage.getItem(USER_KEY);
    if (storedToken) setToken(storedToken);
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser) as AuthUser);
      } catch {
        localStorage.removeItem(USER_KEY);
      }
    }
    setLoading(false);
  }, []);

  const requestOtpCode = useCallback(async (phone: string) => {
    const res = await requestOtp(phone);
    return res.mock;
  }, []);

  const login = useCallback(async (phone: string, code: string) => {
    const res = await verifyOtp(phone, code);
    writeStoredToken(res.token);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    setToken(res.token);
    setUser(res.user);
    return res.user as AuthUser;
  }, []);

  const logout = useCallback(() => {
    void logoutSession();
    writeStoredToken(null);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      login,
      requestOtpCode,
      logout,
      isAuthenticated: !!token,
    }),
    [token, user, loading, login, requestOtpCode, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans AuthProvider");
  return ctx;
}
