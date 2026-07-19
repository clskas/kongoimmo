"use client";
import { useI18n, type Locale } from "@/i18n/context";

const labels: Record<Locale, string> = { fr: "FR", en: "EN", ln: "LN", sw: "SW" };

export function LanguageSelector() {
  const { locale, setLocale } = useI18n();

  return (
    <div className="flex gap-0.5">
      {(Object.keys(labels) as Locale[]).map((l) => (
        <button key={l} onClick={() => setLocale(l)}
          className={`rounded-full px-1.5 py-0.5 text-[8px] font-semibold transition-colors ${locale === l ? "bg-white text-earth" : "text-white/70 hover:text-white"}`}>
          {labels[l]}
        </button>
      ))}
    </div>
  );
}
