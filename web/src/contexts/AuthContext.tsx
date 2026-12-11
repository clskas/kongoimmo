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
import { logoutSession, requestOtp, USE_HTTPONLY, verifyOtp, type LoginTarget, type SessionUser } from "@/lib/api";

const TOKEN_KEY = "kongoimmo_token";
const USER_KEY = "kongoimmo_user";
const PIN_HASH_KEY = "kongoimmo_pin_hash";
const PIN_UNLOCKED_KEY = "kongoimmo_pin_unlocked";

async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function readStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  // Toujours localStorage : rester connecté jusqu'à déconnexion
  return localStorage.getItem(TOKEN_KEY);
}

function writeStoredToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
  if (USE_HTTPONLY) {
    // miroir sessionStorage non utilisé pour la persistance longue
  }
}

export type AuthUser = SessionUser;

interface AuthContextValue {
  token: string | null;
  user: AuthUser | null;
  loading: boolean;
  login: (target: LoginTarget, code: string) => Promise<AuthUser>;
  requestOtpCode: (target: LoginTarget) => Promise<string | undefined>;
  /** Remplace jeton + utilisateur (ex. après liaison d'un téléphone / e-mail). */
  updateSession: (token: string, user: AuthUser) => void;
  logout: () => void;
  logoutAndClearPin: () => void;
  isAuthenticated: boolean;
  needsPinSetup: boolean;
  needsPinUnlock: boolean;
  setPin: (pin: string) => Promise<void>;
  unlockWithPin: (pin: string) => Promise<boolean>;
  markUnlocked: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsPinSetup, setNeedsPinSetup] = useState(false);
  const [needsPinUnlock, setNeedsPinUnlock] = useState(false);

  useEffect(() => {
    const storedToken = readStoredToken();
    const storedUser = localStorage.getItem(USER_KEY);
    const hasPin = !!localStorage.getItem(PIN_HASH_KEY);
    const unlocked = sessionStorage.getItem(PIN_UNLOCKED_KEY) === "1";
    if (storedToken) setToken(storedToken);
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser) as AuthUser);
      } catch {
        localStorage.removeItem(USER_KEY);
      }
    }
    if (storedToken) {
      if (!hasPin) setNeedsPinSetup(true);
      else if (!unlocked) setNeedsPinUnlock(true);
    }
    setLoading(false);
  }, []);

  const requestOtpCode = useCallback(async (target: LoginTarget) => {
    const res = await requestOtp(target);
    return res.mock;
  }, []);

  const updateSession = useCallback((newToken: string, newUser: AuthUser) => {
    writeStoredToken(newToken);
    localStorage.setItem(USER_KEY, JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  }, []);

  const login = useCallback(async (target: LoginTarget, code: string) => {
    const res = await verifyOtp(target, code);
    writeStoredToken(res.token);
    localStorage.setItem(USER_KEY, JSON.stringify(res.user));
    setToken(res.token);
    setUser(res.user);
    const hasPin = !!localStorage.getItem(PIN_HASH_KEY);
    if (!hasPin) {
      setNeedsPinSetup(true);
      setNeedsPinUnlock(false);
    } else {
      sessionStorage.setItem(PIN_UNLOCKED_KEY, "1");
      setNeedsPinSetup(false);
      setNeedsPinUnlock(false);
    }
    return res.user as AuthUser;
  }, []);

  const setPin = useCallback(async (pin: string) => {
    if (!/^\d{4,6}$/.test(pin)) throw new Error("PIN invalide");
    const hash = await sha256(`kongoimmo::${pin}`);
    localStorage.setItem(PIN_HASH_KEY, hash);
    sessionStorage.setItem(PIN_UNLOCKED_KEY, "1");
    setNeedsPinSetup(false);
    setNeedsPinUnlock(false);
  }, []);

  const unlockWithPin = useCallback(async (pin: string) => {
    const expected = localStorage.getItem(PIN_HASH_KEY);
    if (!expected) return false;
    const hash = await sha256(`kongoimmo::${pin}`);
    if (hash !== expected) return false;
    sessionStorage.setItem(PIN_UNLOCKED_KEY, "1");
    setNeedsPinUnlock(false);
    return true;
  }, []);

  const markUnlocked = useCallback(() => {
    sessionStorage.setItem(PIN_UNLOCKED_KEY, "1");
    setNeedsPinUnlock(false);
  }, []);

  const logout = useCallback(() => {
    void logoutSession();
    writeStoredToken(null);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(PIN_UNLOCKED_KEY);
    setToken(null);
    setUser(null);
    setNeedsPinSetup(false);
    setNeedsPinUnlock(false);
  }, []);

  const logoutAndClearPin = useCallback(() => {
    logout();
    localStorage.removeItem(PIN_HASH_KEY);
  }, [logout]);

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      login,
      requestOtpCode,
      updateSession,
      logout,
      logoutAndClearPin,
      isAuthenticated: !!token,
      needsPinSetup,
      needsPinUnlock,
      setPin,
      unlockWithPin,
      markUnlocked,
    }),
    [
      token,
      user,
      loading,
      login,
      requestOtpCode,
      updateSession,
      logout,
      logoutAndClearPin,
      needsPinSetup,
      needsPinUnlock,
      setPin,
      unlockWithPin,
      markUnlocked,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans AuthProvider");
  return ctx;
}
