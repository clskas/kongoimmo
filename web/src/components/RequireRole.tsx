"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "./Button";

export type AppRole = "seeker" | "owner" | "agency" | "admin";

type Props = {
  children: ReactNode;
  roles: AppRole[];
  redirectTo?: string;
};

const ROLE_LABELS: Record<AppRole, string> = {
  seeker: "chercheur",
  owner: "propriétaire",
  agency: "agence",
  admin: "administrateur",
};

export function RequireRole({ children, roles, redirectTo = "/login" }: Props) {
  const { isAuthenticated, loading, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) {
      router.replace(`${redirectTo}?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    if (user && !roles.includes(user.role as AppRole)) {
      router.replace("/home");
    }
  }, [loading, isAuthenticated, user, roles, router, redirectTo]);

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

  if (user && !roles.includes(user.role as AppRole)) {
    return (
      <div className="rounded-card border border-sand bg-white p-6 text-center">
        <p className="mb-2 text-sm font-medium text-earth">Accès réservé</p>
        <p className="mb-3 text-sm text-gray-600">
          Cette page est réservée aux profils : {roles.map((r) => ROLE_LABELS[r]).join(", ")}.
        </p>
        <Link href="/home">
          <Button variant="secondary">Retour à l&apos;accueil</Button>
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}

export function roleLabel(role?: string): string {
  if (!role) return "";
  return ROLE_LABELS[role as AppRole] || role;
}
