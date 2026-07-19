"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="fr">
      <body style={{ fontFamily: "system-ui", padding: 24, textAlign: "center" }}>
        <h1 style={{ fontSize: 18 }}>KongoImmo — erreur</h1>
        <p style={{ color: "#666", fontSize: 13 }}>{error.message || "Erreur inattendue"}</p>
        <button type="button" onClick={reset} style={{ marginTop: 12, padding: "8px 16px" }}>
          Réessayer
        </button>
      </body>
    </html>
  );
}
