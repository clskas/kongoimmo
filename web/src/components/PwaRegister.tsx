"use client";

import { useEffect } from "react";

/** Enregistre le service worker PWA (production / HTTPS uniquement). */
export function PwaRegister() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;
    // En local HTTP, le SW peut gêner le hot-reload — activer seulement hors localhost
    // sauf si on force via query ?pwa=1
    const isLocal = /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);
    const force = new URLSearchParams(window.location.search).has("pwa");
    if (isLocal && !force && process.env.NODE_ENV !== "production") return;

    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* silencieux — PWA optionnelle */
    });
  }, []);

  return null;
}
