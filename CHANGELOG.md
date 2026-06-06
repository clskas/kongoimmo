# Changelog

Format basé sur [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/).

## [0.1.0] — 2026-06-06

Première version de développement — phases 1 à 3 du prototype KongoImmo.

### Ajouté

**Authentification**
- Connexion OTP par téléphone (mock SMS en dev)
- JWT Bearer, rôles utilisateur (`seeker`, `owner`, `agency`, `admin`)

**Biens immobiliers**
- CRUD annonces avec PostGIS (`/properties`, `/properties/nearby`)
- Filtres : commune, type, budget, chambres, équipements, certifiés
- Affichage web avec carte Leaflet (`/search`)

**Social & confiance**
- Favoris, messagerie (conversations), avis utilisateurs
- Vérifications identité (CNI) et titre foncier
- Niveaux de confiance 0–3, badges de certification
- Signalements d'arnaque (`POST /reports`)

**Paiements**
- Escrow 5 étapes (simulation Mobile Money en dev)
- Taux USD/CDF mock BCC (`GET /exchange-rate`)

**Gestion locative**
- Tableau de bord propriétaire (`/dashboard/owner`, page `/gestion`)
- Tableau de bord agence (`/dashboard/agency`, page `/agence`)
- Contrats locatifs CRUD
- Rapport mensuel PDF (mock JSON)

**Clients**
- API Express TypeScript (port 4000)
- Web Next.js 14 mobile-first, labels FR
- App Flutter prototype (données statiques, API non branchée)

**Documentation**
- OpenAPI 3.0 + Swagger UI (`GET /api/docs`)
- Architecture, sécurité, ADR, guides utilisateur FR
- Page d'aide web (`/aide`)

### Mock / limitations connues

- SMS OTP loggé en console ; code renvoyé en réponse dev
- Mobile Money : avancement escrow sans paiement réel
- Upload CNI/titre : URLs mock, auto-approuvé en dev
- PDF mensuel : métadonnées JSON uniquement
- App mobile Flutter non connectée à l'API
- Pas de pipeline CI GitHub Actions (script `docs:check` local uniquement)

[0.1.0]: https://github.com/kongoimmo/kongoimmo/releases/tag/v0.1.0
