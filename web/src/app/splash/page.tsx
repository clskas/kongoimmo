import Link from "next/link";
import { Button } from "@/components/Button";
import { Logo } from "@/components/Logo";

export default function SplashPage() {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-gradient-to-br from-earth via-gold to-[#F0A030] shadow-xl">
      <div className="flex flex-1 flex-col items-center justify-center px-7 text-center">
        <div className="mb-5 flex h-24 w-24 items-center justify-center rounded-[26px] border border-white/25 bg-white/15 p-3 shadow-[0_0_0_12px_rgba(255,255,255,0.08),0_0_0_24px_rgba(255,255,255,0.04)]">
          <Logo size={72} />
        </div>
        <h1 className="mb-1 text-3xl font-bold text-white">KongoImmo</h1>
        <p className="mb-8 text-[9px] tracking-[3px] text-white/45">
          IMMOBILIER DE CONFIANCE · RDC
        </p>
        <p className="mb-10 max-w-[220px] text-xs leading-relaxed text-white/70">
          Trouvez, vérifiez et payez votre bien immobilier en toute sécurité en RD Congo.
        </p>
        <Link href="/home" className="w-full">
          <Button>🔍 Explorer les biens</Button>
        </Link>
        <Link href="/login" className="mt-2 w-full">
          <Button variant="secondary" className="border-white/20 text-white/55">
            J&apos;ai déjà un compte
          </Button>
        </Link>
        <p className="mt-5 text-[9px] text-white/25">
          🔒 M-Pesa · Airtel Money · Orange Money
        </p>
      </div>
    </div>
  );
}
