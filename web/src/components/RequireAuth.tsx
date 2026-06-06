"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "./Button";

type Props = {
  children: ReactNode;
  redirectTo?: string;
};

export function RequireAuth({ children, redirectTo = "/login" }: Props) {
  const { isAuthenticated, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.replace(`${redirectTo}?redirect=${encodeURIComponent(window.location.pathname)}`);
    }
  }, [loading, isAuthenticated, router, redirectTo]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-gray-500">
        Chargement…
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="rounded-card border border-sand bg-white p-6 text-center">
        <p className="mb-3 text-sm text-gray-600">Connexion requise pour accéder à cette page.</p>
        <Link href={redirectTo}>
          <Button>Se connecter</Button>
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
