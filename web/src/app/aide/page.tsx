import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { CONTACT_EMAIL } from "@/lib/contact";

const guides = [
  {
    slug: "locataire",
    title: "Guide locataire",
    emoji: "🔑",
    summary: "Créer un compte, chercher un logement, payer en sécurité et signaler les arnaques.",
    href: "/aide/locataire",
  },
  {
    slug: "proprietaire",
    title: "Guide propriétaire",
    emoji: "🏠",
    summary: "Publier une annonce, vérifier votre identité, certifier un bien et gérer les loyers.",
    href: "/aide/proprietaire",
  },
  {
    slug: "agence",
    title: "Guide agence",
    emoji: "🏢",
    summary: "Compte Agence Pro, portefeuille multi-biens et statistiques.",
    href: "/aide/agence",
  },
  {
    slug: "faq",
    title: "Questions fréquentes",
    emoji: "❓",
    summary: "Paiements, devises USD/CDF, communes de Kinshasa, arnaques.",
    href: "/aide/faq",
  },
];

export default function AidePage() {
  return (
    <AppShell subtitle="Centre d'aide" title="Comment utiliser KongoImmo">
      <p className="mb-3 text-[11px] leading-relaxed text-gray-600">
        Guides simples en français pour Kinshasa. Pas besoin d&apos;être expert en informatique.
      </p>

      <div className="space-y-2">
        {guides.map((g) => (
          <Link
            key={g.slug}
            href={g.href}
            className="block rounded-[11px] border border-sand bg-white p-3 transition-shadow hover:shadow-md"
          >
            <div className="flex items-start gap-2.5">
              <span className="text-2xl">{g.emoji}</span>
              <div>
                <div className="text-xs font-semibold text-ink">{g.title}</div>
                <div className="mt-0.5 text-[10px] leading-snug text-gray-500">{g.summary}</div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="section-label mb-1.5 mt-4">Raccourcis application</div>
      <div className="grid grid-cols-2 gap-2 text-[10px]">
        <Link href="/login" className="rounded-lg border border-sand p-2 text-gold">
          Connexion OTP
        </Link>
        <Link href="/search" className="rounded-lg border border-sand p-2 text-gold">
          Rechercher
        </Link>
        <Link href="/trust" className="rounded-lg border border-sand p-2 text-gold">
          Confiance
        </Link>
        <Link href="/escrow" className="rounded-lg border border-sand p-2 text-gold">
          Paiement sécurisé
        </Link>
      </div>

      <div className="section-label mb-1.5 mt-4">Nous contacter</div>
      <div className="rounded-[11px] border border-sand bg-white p-3 text-[11px] leading-relaxed text-gray-600">
        Une question, un problème avec votre compte ou une annonce ? Écrivez-nous à{" "}
        <a href={`mailto:${CONTACT_EMAIL}?subject=KongoImmo%20-%20Assistance`} className="font-semibold text-gold underline">
          {CONTACT_EMAIL}
        </a>
        . Nous répondons en français, en général sous 48 heures ouvrées.
      </div>
    </AppShell>
  );
}
