"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[KongoImmo]", error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[50vh] max-w-md flex-col items-center justify-center gap-3 px-4 text-center">
      <p className="text-sm font-semibold text-ink">Une erreur est survenue</p>
      <p className="text-[11px] text-gray-500">
        {error.message || "Réessayez dans un instant."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-lg bg-[#8B5000] px-4 py-2 text-sm text-white"
      >
        Réessayer
      </button>
      <Link href="/home" className="text-[11px] text-[#8B5000] underline">
        Retour à l&apos;accueil
      </Link>
    </div>
  );
}
