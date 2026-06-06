# ADR 0001 — Stack technique KongoImmo

**Date:** 2026-06-06  
**Statut:** Accepté

## Contexte

KongoImmo est une plateforme immobilière pour la RD Congo (Kinshasa) avec géolocalisation, vérification d'identité, escrow Mobile Money et gestion locative. Les specs (PRD, Cahier des charges, prototype HTML) définissent une architecture multi-clients avec API centralisée.

## Décision

| Couche | Technologie | Rôle |
|--------|-------------|------|
| **API** | Node.js 20 + Express + TypeScript | REST API, auth OTP, PostGIS, business logic |
| **Web** | Next.js 14+ (App Router) + TypeScript + Tailwind CSS | PWA mobile-first, labels FR |
| **Mobile** | Flutter 3.x (Android-first) | App native, thème partagé |
| **Base de données** | PostgreSQL 16 + PostGIS 3.4 | Données relationnelles + requêtes géospatiales |
| **Auth** | Téléphone + OTP (SMS mock en dev) | JWT après vérification OTP |
| **Dev local** | Docker Compose (PostGIS) | Environnement reproductible |

## Rationale

1. **Node.js + Express** — Écosystème riche pour API REST, bon support TypeScript, déploiement simple (Railway, Render, VPS).
2. **Next.js 14 App Router** — SSR/SSG pour SEO annonces, React Server Components, excellent DX avec TypeScript.
3. **Flutter** — Une codebase pour Android/iOS, adoption forte en Afrique, performance native.
4. **PostgreSQL + PostGIS** — Standard pour données immobilières avec `ST_DWithin`, index GiST sur géométries.
5. **Pas de PHP/WAMP** — Les specs ciblent une stack moderne découplée ; WAMP n'est pas adapté pour PostGIS ni le déploiement mobile.

## Conséquences

- Deux runtimes Node (api + web) + Flutter SDK requis en dev.
- Schéma SQL versionné dans `docs/database/schema.sql`.
- OTP mock loggé en console en développement.
- Exchange rate BCC mocké côté API.

## Alternatives rejetées

| Alternative | Raison du rejet |
|-------------|-----------------|
| Laravel/PHP | Non aligné avec les specs ; PostGIS moins intégré |
| MongoDB | Relations complexes (escrow, contrats, messages) |
| React Native seul | Flutter préféré pour Android-first RDC |
