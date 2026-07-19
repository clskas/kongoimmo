"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { io, Socket } from "socket.io-client";
import { useAuth } from "@/contexts/AuthContext";

type SocketContextType = {
  socket: Socket | null;
  connected: boolean;
  notificationTick: number;
};

const SocketContext = createContext<SocketContextType>({ socket: null, connected: false, notificationTick: 0 });

export function SocketProvider({ children }: { children: ReactNode }) {
  const { token, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [notificationTick, setNotificationTick] = useState(0);

  useEffect(() => {
    if (!isAuthenticated || !token) { setSocket(null); setConnected(false); return; }
    const url = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
    const s = io(url, { auth: { token }, transports: ["websocket", "polling"] });
    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));
    s.on("notification:new", () => setNotificationTick(n => n + 1));
    setSocket(s);
    return () => { s.disconnect(); };
  }, [isAuthenticated, token]);

  return <SocketContext.Provider value={{ socket, connected, notificationTick }}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  return useContext(SocketContext);
}
