# Réponse à App Review — Guideline 2.1 (Information Needed)

Rejet du 16/12/2026 sur iOS 1.0.3 (build 29952692). Apple demande une vidéo sur iPhone réel
et les 6 informations ci-dessous, à envoyer en réponse **et** à recopier dans
« App Review Information → Notes ».

## Vidéo à joindre

Apple demande un iPhone réel. Vidéo disponible en attendant : enregistrement du **simulateur iOS** produit par le workflow
`.github/workflows/ios-review-video.yml` (serveur de test, annonces d'exemple) — à présenter comme tel.

Ordre conseillé (2-3 min, enregistrement d'écran iOS) :
1. Lancement de l'app depuis l'écran d'accueil.
2. Connexion avec le numéro de démo (+243000000000) et le code fixe.
3. Accueil → recherche (filtre commune / prix) → fiche d'un bien (photos, prix USD/CDF).
4. Ajout aux favoris.
5. Contacter le propriétaire → envoi d'un message.
6. Fiche du bien → ⋮ → « Signaler cette annonce » ; dans la conversation, ⋮ → « Signaler » puis « Bloquer cet utilisateur ».
7. Profil → « Supprimer mon compte » → « Supprimer définitivement » (sur le serveur de test uniquement).

⚠️ La production n'a aucune annonce aujourd'hui : il faut en publier quelques-unes avant la
vidéo et avant de renvoyer à l'examen, sinon l'app paraît vide (2.1 « App Completeness »).

## Texte de réponse (en anglais)

```
Hello,

Thank you for your review. Please find the requested information below; a screen recording of the app is attached (made on the iOS Simulator, see point 1). We have also added this information to the App Review Notes.

1. Screen recording
Attached. We do not have a physical iPhone available yet, so this recording was made on the iOS Simulator (latest iOS) with the release candidate build, connected to a test server with sample listings. It starts with launching the app and shows: sign-in with the demo account, browsing and searching listings, a listing's details, favorites, messaging a property owner, reporting a listing, reporting and blocking a user, and the full account deletion flow (Profile > "Supprimer mon compte").

2. Purpose and target audience
KongoImmo is a real-estate listings app for the Democratic Republic of the Congo (mainly Kinshasa), in French. It is for people looking to rent or buy a house, apartment, land or commercial space, and for owners and agencies who publish listings. In Kinshasa, property search relies on informal intermediaries and scams are common (fake listings, deposits requested before any visit). KongoImmo gathers reviewed listings with prices in USD and CDF, verified-owner badges, in-app messaging, and tools to report listings and block users.

3. How to access the main features
- Sign-in is passwordless by SMS one-time code. Demo account: enter the phone number given in the "User name" field (+243000000000); the app accepts the fixed code given in the "Password" field instead of an SMS.
- Home: featured listings and shortcuts. Search: filters by commune, price, bedrooms and property type. Tap a listing for photos, price and details.
- "Contacter le propriétaire" on a listing opens a conversation with the owner (Messages tab).
- Favorites: heart icon at the top of a listing; saved listings are in Home > "Mes favoris".
- Report a listing: on the listing page, menu (top right) > "Signaler cette annonce". Report or block a user: in a conversation, menu (top right) > "Signaler" / "Bloquer cet utilisateur". Reports are reviewed by our moderation team.
- Account deletion: Profile > "Supprimer mon compte". A web page is also available: https://kongoimmo.afri-soft.com/suppression-compte
- Creating a listing: Home > "Publier" shortcut, or "Gestion" > "Publier une annonce" (photos, price, location). Listings are reviewed by our team before publication.

4. External services
- Our own backend API (NestJS, PostgreSQL), hosted on our servers (kongoimmo-api.afri-soft.com).
- Afrisoft SMS Hub (our own SMS gateway) to send one-time sign-in codes.
- Our own mail server (mail.afri-soft.com) for transactional emails.
No third-party analytics, advertising, tracking, payment processor or AI service is used.

5. Regional differences
The app works the same in all regions. Its content (listings) is about properties in the DR Congo and the interface is in French.

6. Regulated industry / third-party material
The app is a listings and messaging platform; it does not act as a broker, does not process payments and does not handle funds. Listings, photos and messages are published by users, who confirm they hold the rights to what they publish (terms of use). No protected third-party material is included.

7. In-App Purchase
None. The app offers no purchases, subscriptions or paid features.

Best regards,
The KongoImmo team
```
