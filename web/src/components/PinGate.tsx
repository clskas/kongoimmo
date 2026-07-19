"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/Button";

/** Gate PIN après restauration de session (évite SMS à chaque visite). */
export function PinGate({ children }: { children: ReactNode }) {
  const {
    loading,
    isAuthenticated,
    needsPinSetup,
    needsPinUnlock,
    setPin,
    unlockWithPin,
    markUnlocked,
  } = useAuth();
  const [pin, setPinValue] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [forceUnlock, setForceUnlock] = useState(false);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "hidden") {
        sessionStorage.removeItem("kongoimmo_pin_unlocked");
        setForceUnlock(true);
      } else if (document.visibilityState === "visible") {
        const unlocked = sessionStorage.getItem("kongoimmo_pin_unlocked") === "1";
        const hasPin = !!localStorage.getItem("kongoimmo_pin_hash");
        if (hasPin && !unlocked) setForceUnlock(true);
        else setForceUnlock(false);
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-gray-500">
        Chargement…
      </div>
    );
  }

  const showPin = isAuthenticated && (needsPinSetup || needsPinUnlock || forceUnlock);

  if (!showPin) {
    return <>{children}</>;
  }

  const setup = needsPinSetup;
  const title = setup ? "Créez votre code PIN" : "Entrez votre PIN";
  const subtitle = setup
    ? "Ce code local évite un SMS à chaque connexion sur le territoire congolais."
    : "Déverrouillez votre session sans SMS.";

  async function submit() {
    setError(null);
    setBusy(true);
    try {
      if (setup) {
        if (pin.length < 4 || pin !== confirm) {
          setError("PIN 4–6 chiffres, confirmation identique.");
          return;
        }
        await setPin(pin);
        setForceUnlock(false);
      } else {
        const ok = await unlockWithPin(pin);
        if (!ok) {
          setError("PIN incorrect");
          return;
        }
        markUnlocked();
        setForceUnlock(false);
        setPinValue("");
      }
    } catch {
      setError("Erreur PIN");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto mt-10 max-w-sm rounded-[12px] border border-sand bg-white p-6 shadow-sm">
      <h1 className="mb-1 text-lg font-bold text-earth">{title}</h1>
      <p className="mb-4 text-xs text-gray-600">{subtitle}</p>
      <label className="mb-1 block text-[10px] font-semibold text-gray-500">PIN</label>
      <input
        type="password"
        inputMode="numeric"
        maxLength={6}
        value={pin}
        onChange={(e) => setPinValue(e.target.value.replace(/\D/g, ""))}
        className="mb-3 w-full rounded-[10px] border border-sand px-3 py-2 text-sm"
      />
      {setup && (
        <>
          <label className="mb-1 block text-[10px] font-semibold text-gray-500">Confirmation</label>
          <input
            type="password"
            inputMode="numeric"
            maxLength={6}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value.replace(/\D/g, ""))}
            className="mb-3 w-full rounded-[10px] border border-sand px-3 py-2 text-sm"
          />
        </>
      )}
      {error && <p className="mb-2 text-[10px] text-alert">{error}</p>}
      <Button type="button" disabled={busy} onClick={() => void submit()}>
        {busy ? "…" : setup ? "Enregistrer le PIN" : "Déverrouiller"}
      </Button>
    </div>
  );
}
