"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/Button";
import { useAuth } from "@/contexts/AuthContext";
import { requestLink, verifyLink, type LoginTarget } from "@/lib/api";

type Kind = "phone" | "email";

/**
 * « Méthodes de connexion » : affiche le téléphone et l'e-mail du compte et permet
 * de lier (ou changer) l'un ou l'autre après vérification par code.
 */
export function LoginMethods({
  phone,
  email,
  onLinked,
}: {
  phone: string | null | undefined;
  email: string | null | undefined;
  onLinked?: (user: { phone: string | null; email: string | null }) => void;
}) {
  const { token, updateSession } = useAuth();
  const [editing, setEditing] = useState<Kind | null>(null);
  const [value, setValue] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const target = (): LoginTarget => (editing === "phone" ? { phone: value } : { email: value.trim() });

  function open(kind: Kind) {
    setEditing(kind);
    setValue(kind === "phone" ? "+243" : "");
    setCode("");
    setCodeSent(false);
    setHint(null);
    setError(null);
    setSuccess(null);
  }

  async function send() {
    if (!token || !editing) return;
    setError(null);
    setLoading(true);
    try {
      const res = await requestLink(token, target());
      if (res.alreadyLinked) {
        setSuccess(res.message);
        setEditing(null);
        return;
      }
      setCodeSent(true);
      setResendIn(45);
      setHint(res.mock ? `Code dev : ${res.mock}` : editing === "phone" ? "Code envoyé par SMS" : "Code envoyé par e-mail");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Envoi impossible");
    } finally {
      setLoading(false);
    }
  }

  async function confirm() {
    if (!token || !editing) return;
    setError(null);
    setLoading(true);
    try {
      const res = await verifyLink(token, target(), code);
      updateSession(res.token, res.user);
      onLinked?.(res.user);
      setSuccess(res.message);
      setEditing(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Code invalide ou expiré");
    } finally {
      setLoading(false);
    }
  }

  const row = (kind: Kind, current: string | null | undefined) => (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <div className="text-[10px] font-semibold uppercase text-gray-500">
          {kind === "phone" ? "📱 Téléphone (SMS)" : "✉️ E-mail"}
        </div>
        <div className={`truncate text-xs ${current ? "text-ink" : "text-gray-400"}`}>
          {current || "Non lié"}
          {current && <span className="ml-1.5 text-[10px] font-semibold text-forest">✓ vérifié</span>}
        </div>
      </div>
      <button
        type="button"
        onClick={() => open(kind)}
        className="shrink-0 rounded-btn border border-gold px-3 py-1.5 text-[11px] font-semibold text-gold hover:bg-cream"
      >
        {current ? "Modifier" : "Lier"}
      </button>
    </div>
  );

  return (
    <div className="rounded-card border border-sand p-3">
      <div className="text-[10px] font-semibold uppercase text-gray-500">Méthodes de connexion</div>
      <p className="mb-1 text-[10px] text-gray-400">
        Liez votre numéro et votre e-mail pour vous connecter avec l&apos;un ou l&apos;autre.
      </p>
      <div className="divide-y divide-sand">
        {row("phone", phone)}
        {row("email", email)}
      </div>
      {success && <p className="mt-2 rounded-lg bg-green-50 p-2 text-[11px] text-forest">{success}</p>}

      {editing && (
        <div className="mt-3 space-y-2 rounded-lg bg-cream/60 p-3">
          <label className="text-[10px] font-semibold uppercase text-gray-500">
            {editing === "phone" ? "Nouveau numéro" : "Adresse e-mail"}
          </label>
          <input
            type={editing === "phone" ? "tel" : "email"}
            value={value}
            onChange={(e) => { setValue(e.target.value); setCodeSent(false); }}
            placeholder={editing === "phone" ? "+243 9XX XXX XXX" : "nom@exemple.com"}
            className="w-full rounded-card border border-sand bg-white px-3 py-2 text-xs outline-none focus:border-gold"
          />
          {codeSent && (
            <>
              {hint && <p className="text-[10px] text-earth">{hint}</p>}
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="Code à 6 chiffres"
                className="w-full rounded-card border border-sand bg-white px-3 py-2 text-center text-sm tracking-[0.4em] outline-none focus:border-gold"
              />
            </>
          )}
          {error && <p className="text-[11px] text-alert">{error}</p>}
          <div className="flex gap-2">
            {!codeSent ? (
              <Button onClick={() => void send()} disabled={loading || value.trim().length < 5}>
                {loading ? "Envoi…" : "Envoyer le code"}
              </Button>
            ) : (
              <Button onClick={() => void confirm()} disabled={loading || code.length < 6}>
                {loading ? "Vérification…" : "Confirmer"}
              </Button>
            )}
            <Button variant="secondary" onClick={() => setEditing(null)}>Annuler</Button>
          </div>
          {codeSent && (
            <button
              type="button"
              onClick={() => void send()}
              disabled={resendIn > 0 || loading}
              className="text-[11px] font-semibold text-gold disabled:text-gray-400"
            >
              {resendIn > 0 ? `Renvoyer (${resendIn}s)` : "Renvoyer le code"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
