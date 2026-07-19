import type { Metadata } from "next";
import { AuthProvider } from "@/contexts/AuthContext";
import { CompareProvider } from "@/contexts/CompareContext";
import { SocketProvider } from "@/contexts/SocketContext";
import { ExchangeRateProvider } from "@/contexts/ExchangeRateContext";
import { PinGate } from "@/components/PinGate";
import { I18nProvider } from "@/i18n/context";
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
        <I18nProvider>
          <AuthProvider>
            <ExchangeRateProvider>
              <SocketProvider>
                <CompareProvider>
                  <PinGate>{children}</PinGate>
                </CompareProvider>
              </SocketProvider>
            </ExchangeRateProvider>
          </AuthProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
