"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/Button";
import { useAuth } from "@/contexts/AuthContext";

function LoginForm() {
  const { login, requestOtpCode } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [phone, setPhone] = useState("+243");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const mock = await requestOtpCode(phone);
      setStep("code");
      setHint(
        mock
          ? `Code dev affiché : ${mock} (également dans la console API)`
          : "Code OTP envoyé par SMS"
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Impossible d'envoyer le code. Vérifiez l'API.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const loggedIn = await login(phone, code);
      const role = loggedIn?.role;
      const explicit = searchParams.get("redirect");
      if (explicit) {
        router.replace(explicit);
      } else if (role === "admin") {
        router.replace("/admin");
      } else if (role === "agency") {
        router.replace("/agence");
      } else if (role === "owner") {
        router.replace("/gestion");
      } else {
        router.replace("/home");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Code invalide ou expiré.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell subtitle="Connexion sécurisée" title="Connexion OTP" showNav={false}>
      {step === "phone" ? (
        <form onSubmit={handleRequestOtp} className="space-y-3">
          <label className="block text-[10px] font-semibold text-gray-600">
            Numéro de téléphone
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+243900000001"
            className="w-full rounded-[10px] border border-sand bg-white px-3 py-2 text-sm"
            required
          />
          <p className="text-[9px] text-gray-500">
            En dev, le code OTP s&apos;affiche dans la console de l&apos;API.
          </p>
          {error && <p className="text-[10px] text-alert">{error}</p>}
          <Button type="submit" disabled={loading}>
            {loading ? "Envoi…" : "Recevoir le code OTP"}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleVerify} className="space-y-3">
          <p className="text-[10px] text-gray-600">Code envoyé à {phone}</p>
          {hint && <p className="rounded-lg bg-cream p-2 text-[9px] text-earth">{hint}</p>}
          <label className="block text-[10px] font-semibold text-gray-600">
            Code à 6 chiffres
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            placeholder="123456"
            className="w-full rounded-[10px] border border-sand bg-white px-3 py-2 text-sm tracking-widest"
            required
          />
          {error && <p className="text-[10px] text-alert">{error}</p>}
          <Button type="submit" disabled={loading || code.length < 6}>
            {loading ? "Vérification…" : "Se connecter"}
          </Button>
          <button
            type="button"
            onClick={() => setStep("phone")}
            className="w-full text-center text-[10px] text-gold underline"
          >
            Changer de numéro
          </button>
        </form>
      )}
    </AppShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-4 text-sm text-gray-500">Chargement…</div>}>
      <LoginForm />
    </Suspense>
  );
}
