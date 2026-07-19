import type { Metadata, Viewport } from "next";
import { AuthProvider } from "@/contexts/AuthContext";
import { CompareProvider } from "@/contexts/CompareContext";
import { SocketProvider } from "@/contexts/SocketContext";
import { ExchangeRateProvider } from "@/contexts/ExchangeRateContext";
import { PinGate } from "@/components/PinGate";
import { PwaRegister } from "@/components/PwaRegister";
import { I18nProvider } from "@/i18n/context";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ||
      process.env.NEXT_PUBLIC_API_URL?.replace(/:\d+$/, "") ||
      "https://afrisofttech-001-site2.btempurl.com",
  ),
  title: "KongoImmo — Immobilier de confiance · RDC",
  description: "Trouvez, vérifiez et payez votre bien immobilier en toute sécurité en RD Congo.",
  applicationName: "KongoImmo",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "KongoImmo",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icon.png", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#8B5000",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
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
        <PwaRegister />
      </body>
    </html>
  );
}
