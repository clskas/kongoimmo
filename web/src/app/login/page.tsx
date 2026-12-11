"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import type { LoginTarget } from "@/lib/api";

type Method = "phone" | "email";
const RESEND_DELAY = 45;

function LoginForm() {
  const { login, requestOtpCode } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [method, setMethod] = useState<Method>("phone");
  const [phone, setPhone] = useState("+243");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"identifier" | "code">("identifier");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const target: LoginTarget = method === "phone" ? { phone } : { email: email.trim() };
  const destination = method === "phone" ? phone : email.trim();

  async function sendCode() {
    setError(null);
    setLoading(true);
    try {
      const mock = await requestOtpCode(target);
      setStep("code");
      setCode("");
      setResendIn(RESEND_DELAY);
      setHint(
        mock
          ? `Code dev affiché : ${mock} (également dans la console API)`
          : method === "phone"
            ? "Code envoyé par SMS"
            : "Code envoyé par e-mail (pensez à vérifier les spams)"
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Impossible d'envoyer le code. Réessayez.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    await sendCode();
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const loggedIn = await login(target, code);
      const role = loggedIn?.role;
      const explicit = searchParams.get("redirect");
      if (explicit && explicit.startsWith("/") && !explicit.startsWith("//")) router.replace(explicit);
      else if (role === "admin") router.replace("/admin");
      else if (role === "agency") router.replace("/agence");
      else if (role === "owner") router.replace("/gestion");
      else router.replace("/home");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Code invalide ou expiré.");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-btn border border-white/15 bg-white/[0.06] px-4 py-3 text-sm text-white placeholder:text-white/35 outline-none transition focus:border-gold focus:bg-white/[0.09]";

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-ink px-6 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image src="/icon.png" alt="" width={84} height={84} className="rounded-[22px] shadow-lg shadow-black/40" priority />
          <h1 className="mt-5 text-[26px] font-extrabold tracking-tight text-white">KongoImmo</h1>
          <p className="mt-1.5 text-[13px] text-white/60">
            {step === "identifier"
              ? "Connectez-vous avec votre numéro ou votre e-mail"
              : `Entrez le code envoyé à ${destination}`}
          </p>
        </div>

        {step === "identifier" ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div role="tablist" aria-label="Méthode de connexion" className="grid grid-cols-2 rounded-btn bg-white/[0.06] p-1">
              {(["phone", "email"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={method === m}
                  onClick={() => { setMethod(m); setError(null); }}
                  className={`rounded-[9px] py-2 text-[13px] font-semibold transition ${
                    method === m ? "bg-gold text-white shadow" : "text-white/60 hover:text-white"
                  }`}
                >
                  {m === "phone" ? "📱 Téléphone" : "✉️ E-mail"}
                </button>
              ))}
            </div>

            {method === "phone" ? (
              <div className="space-y-1.5">
                <label htmlFor="phone" className="block text-[11px] font-semibold uppercase tracking-wide text-white/50">
                  Numéro de téléphone
                </label>
                <input
                  id="phone"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+243900000001"
                  className={inputClass}
                  required
                />
                <p className="text-[11px] text-white/40">Vous recevrez un code à 6 chiffres par SMS.</p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-[11px] font-semibold uppercase tracking-wide text-white/50">
                  Adresse e-mail
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom@exemple.com"
                  className={inputClass}
                  required
                />
                <p className="text-[11px] text-white/40">Vous recevrez un code à 6 chiffres par e-mail.</p>
              </div>
            )}

            <label className="flex items-start gap-2.5 text-[12px] leading-snug text-white/60">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#D47A00]"
              />
              <span>
                J&apos;accepte les conditions d&apos;utilisation et la{" "}
                <Link href="/confidentialite" className="text-gold underline">politique de confidentialité</Link>.
              </span>
            </label>

            {error && <p className="rounded-lg bg-alert/15 px-3 py-2 text-[12px] text-red-300">{error}</p>}

            <button
              type="submit"
              disabled={loading || !accepted}
              className="w-full rounded-btn bg-gold py-3 text-sm font-bold text-white transition hover:bg-[#bf6e00] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? "Envoi…" : "Recevoir le code OTP"}
            </button>
            <p className="text-center text-[11px] text-white/35">
              Une fois connecté, vous pourrez lier votre {method === "phone" ? "e-mail" : "numéro"} dans votre profil
              pour vous connecter des deux façons.
            </p>
          </form>
        ) : (
          <form onSubmit={handleVerify} className="space-y-4">
            {hint && <p className="rounded-lg bg-cream p-2.5 text-[12px] text-earth">{hint}</p>}
            <label htmlFor="code" className="block text-[11px] font-semibold uppercase tracking-wide text-white/50">
              Code à 6 chiffres
            </label>
            <input
              id="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              className={`${inputClass} text-center text-2xl font-bold tracking-[0.5em]`}
              autoFocus
              required
            />
            {error && <p className="rounded-lg bg-alert/15 px-3 py-2 text-[12px] text-red-300">{error}</p>}
            <button
              type="submit"
              disabled={loading || code.length < 6}
              className="w-full rounded-btn bg-gold py-3 text-sm font-bold text-white transition hover:bg-[#bf6e00] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? "Vérification…" : "Se connecter"}
            </button>
            <div className="flex items-center justify-between text-[12px]">
              <button type="button" onClick={() => { setStep("identifier"); setError(null); }} className="text-white/60 hover:text-white">
                ← {method === "phone" ? "Changer de numéro" : "Changer d'adresse"}
              </button>
              <button
                type="button"
                onClick={() => void sendCode()}
                disabled={resendIn > 0 || loading}
                className="font-semibold text-gold disabled:text-white/30"
              >
                {resendIn > 0 ? `Renvoyer (${resendIn}s)` : "Renvoyer le code"}
              </button>
            </div>
          </form>
        )}
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ink p-4 text-sm text-white/50">Chargement…</div>}>
      <LoginForm />
    </Suspense>
  );
}
