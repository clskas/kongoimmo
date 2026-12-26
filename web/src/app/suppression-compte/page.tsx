import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { CONTACT_EMAIL } from "@/lib/contact";

export const metadata: Metadata = {
  title: "Supprimer mon compte — KongoImmo",
  description: "Procédure de suppression de compte et des données associées.",
};

// Page publique exigée par Google Play (« Delete account URL » dans Data safety).

export default function DeleteAccountPage() {
  return (
    <AppShell title="Supprimer mon compte">
      <article className="space-y-4 text-xs leading-relaxed text-gray-700">
        <h1 className="text-base font-bold text-earth">Supprimer votre compte KongoImmo</h1>

        <p>KongoImmo est édité par AFRISOFT SARL, Beni, RDC.</p>

        <h2 className="text-sm font-semibold text-earth">Depuis l&apos;application (immédiat)</h2>
        <ol className="list-decimal pl-5 space-y-1">
          <li>Connectez-vous à l&apos;application KongoImmo (Android, iOS ou web).</li>
          <li>Ouvrez <b>Profil</b>.</li>
          <li>Touchez <b>Supprimer mon compte</b> puis confirmez.</li>
        </ol>
        <p>
          <Link href="/profil" className="text-gold underline">Aller à mon profil</Link>
        </p>

        <h2 className="text-sm font-semibold text-earth">Sans accès à l&apos;application</h2>
        <p>
          Écrivez à <a href={`mailto:${CONTACT_EMAIL}?subject=Suppression%20de%20compte`} className="text-gold underline">{CONTACT_EMAIL}</a>{" "}
          depuis une adresse que vous contrôlez en indiquant le numéro de téléphone du compte. Nous vous
          enverrons un code SMS pour confirmer que vous en êtes titulaire, puis supprimerons le compte sous 30 jours.
        </p>

        <h2 className="text-sm font-semibold text-earth">Données supprimées</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>Numéro de téléphone, nom, initiales.</li>
          <li>Favoris, notifications, documents de vérification.</li>
          <li>Vos annonces sont retirées de la recherche (archivées).</li>
        </ul>

        <h2 className="text-sm font-semibold text-earth">Données conservées (anonymisées)</h2>
        <p>
          Les transactions de paiement, contrats de bail et quittances déjà émis sont conservés sans lien
          avec votre identité, pour nos obligations comptables et légales. Les messages déjà envoyés restent
          visibles par leurs destinataires sous un nom anonyme.
        </p>
      </article>
    </AppShell>
  );
}
