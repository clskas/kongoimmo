import type { Metadata } from "next";
import { AuthProvider } from "@/contexts/AuthContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "KongoImmo — Immobilier de confiance · RDC",
  description: "Trouvez, vérifiez et payez votre bien immobilier en toute sécurité en RD Congo.",
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icon.png", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className="antialiased min-h-screen bg-sand text-ink">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
