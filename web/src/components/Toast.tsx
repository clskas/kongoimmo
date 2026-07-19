"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type Toast = { id: number; message: string; type: "success" | "error" };

const ToastCtx = createContext<{ toast: (message: string, type?: "success" | "error") => void }>({ toast: () => {} });

let nextId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([]);
  const toast = useCallback((message: string, type: "success" | "error" = "success") => {
    const id = ++nextId;
    setList((p) => [...p, { id, message, type }]);
    setTimeout(() => setList((p) => p.filter((t) => t.id !== id)), 3000);
  }, []);
  return (
    <ToastCtx.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {list.map((t) => (
          <div key={t.id} className={`rounded-lg px-4 py-2 text-xs font-medium text-white shadow-lg animate-in slide-in-from-right ${
            t.type === "success" ? "bg-forest" : "bg-alert"
          }`}>
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  return useContext(ToastCtx);
}
