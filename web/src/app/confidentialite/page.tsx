import type { Metadata } from "next";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Politique de confidentialité — KongoImmo",
  description: "Comment KongoImmo collecte, utilise et protège vos données personnelles.",
};

// URL publique exigée par Google Play (Data safety) et App Store Connect (Privacy Policy URL).
// ⚠️ Faire relire par un juriste avant publication et remplacer les champs [À COMPLÉTER].
const CONTACT_EMAIL = process.env.NEXT_PUBLIC_PRIVACY_EMAIL || "privacy@kongoimmo.cd";
const UPDATED_AT = "11 décembre 2026";

export default function PrivacyPage() {
  return (
    <AppShell title="Confidentialité">
      <article className="prose prose-sm max-w-none space-y-4 text-xs leading-relaxed text-gray-700">
        <h1 className="text-base font-bold text-earth">Politique de confidentialité</h1>
        <p className="text-[10px] text-gray-400">Dernière mise à jour : {UPDATED_AT}</p>

        <p>
          KongoImmo (« nous ») édite la plateforme immobilière KongoImmo, disponible sur le web et sur
          Android / iOS. Responsable du traitement : [À COMPLÉTER : raison sociale, RCCM, adresse à Kinshasa].
        </p>

        <h2 className="text-sm font-semibold text-earth">1. Données collectées</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li><b>Compte</b> : numéro de téléphone (connexion par code SMS), nom, initiales, rôle (chercheur, propriétaire, agence).</li>
          <li><b>Annonces</b> : description, prix, adresse / commune, coordonnées GPS du bien, photos et vidéos.</li>
          <li><b>Vérifications</b> : pièces d&apos;identité et titres de propriété transmis volontairement pour obtenir un badge de confiance.</li>
          <li><b>Messagerie</b> : messages échangés entre utilisateurs via l&apos;application.</li>
          <li><b>Paiements</b> : montants, statut et référence des transactions Mobile Money (séquestre). Nous ne stockons aucun code PIN Mobile Money ni numéro de carte.</li>
          <li><b>Technique</b> : journaux de connexion (adresse IP, date), nécessaires à la sécurité.</li>
        </ul>
        <p>Le code PIN de déverrouillage de l&apos;application mobile reste sur votre téléphone (haché) et ne nous est jamais transmis.</p>

        <h2 className="text-sm font-semibold text-earth">2. Finalités</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>Créer et sécuriser votre compte ; publier et rechercher des biens.</li>
          <li>Mettre en relation locataires, acheteurs, propriétaires et agences.</li>
          <li>Lutter contre la fraude (vérifications, signalements, modération).</li>
          <li>Exécuter les paiements sécurisés et établir contrats et quittances.</li>
        </ul>
        <p>Nous ne vendons pas vos données et n&apos;affichons pas de publicité ciblée à partir de celles-ci.</p>

        <h2 className="text-sm font-semibold text-earth">3. Partage</h2>
        <p>
          Vos données sont partagées uniquement avec : les autres utilisateurs, pour ce que vous publiez
          (annonce, nom, note) ; notre prestataire de paiement et d&apos;envoi de SMS (SerdiPay) ; notre
          hébergeur (Hetzner Online GmbH, centres de données dans l&apos;Union européenne) ; les autorités,
          sur réquisition légale.
        </p>

        <h2 className="text-sm font-semibold text-earth">4. Durée de conservation</h2>
        <p>
          Les données du compte sont conservées tant que le compte est actif. Après suppression, les données
          personnelles sont effacées immédiatement ; les traces de transactions, contrats et quittances sont
          conservées de façon anonymisée pour les obligations comptables et légales.
        </p>

        <h2 className="text-sm font-semibold text-earth">5. Vos droits et suppression du compte</h2>
        <p>
          Vous pouvez consulter et modifier vos informations depuis votre profil, et supprimer votre compte
          à tout moment depuis l&apos;application (Profil → « Supprimer mon compte ») ou en suivant la
          procédure décrite sur <Link href="/suppression-compte" className="text-gold underline">la page de suppression de compte</Link>.
        </p>

        <h2 className="text-sm font-semibold text-earth">6. Sécurité</h2>
        <p>
          Les échanges sont chiffrés (HTTPS/TLS). L&apos;accès aux données est limité au personnel habilité et
          chaque action d&apos;administration est journalisée.
        </p>

        <h2 className="text-sm font-semibold text-earth">7. Mineurs</h2>
        <p>Le service est réservé aux personnes âgées de 18 ans et plus.</p>

        <h2 className="text-sm font-semibold text-earth">8. Contact</h2>
        <p>
          Pour toute question : <a href={`mailto:${CONTACT_EMAIL}`} className="text-gold underline">{CONTACT_EMAIL}</a>.
        </p>
      </article>
    </AppShell>
  );
}
