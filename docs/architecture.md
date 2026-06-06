# Architecture KongoImmo

Plateforme immobilière de confiance pour Kinshasa (RD Congo) — API centralisée, clients web et mobile.

## Vue d'ensemble

```mermaid
flowchart TB
  subgraph clients [Clients]
    WEB[Next.js Web PWA]
    MOB[Flutter Mobile]
  end

  subgraph api [API Express]
    AUTH[Auth OTP + JWT]
    PROP[Biens PostGIS]
    MSG[Messages]
    ESC[Escrow 5 étapes]
    VERIF[Vérifications]
    DASH[Dashboards]
  end

  subgraph data [Données]
    PG[(PostgreSQL 16 + PostGIS)]
  end

  subgraph externe [Services externes — bientôt]
    SMS[SMS OTP]
    MM[Mobile Money]
    BCC[Taux BCC]
  end

  WEB --> AUTH
  MOB -.-> AUTH
  WEB --> PROP
  WEB --> ESC
  WEB --> DASH
  AUTH --> PG
  PROP --> PG
  MSG --> PG
  ESC --> PG
  VERIF --> PG
  DASH --> PG
  AUTH -.-> SMS
  ESC -.-> MM
  PROP -.-> BCC
```

## Flux de données — recherche d'un bien

```mermaid
sequenceDiagram
  participant U as Locataire
  participant W as Web Next.js
  participant A as API
  participant DB as PostgreSQL

  U->>W: Filtres commune, budget, carte
  W->>A: GET /properties?commune=Gombe&budgetMax=500
  A->>DB: SELECT avec filtres + JOIN owner
  DB-->>A: Rows
  A-->>W: JSON biens
  W->>A: GET /properties/nearby?lat=&lng=
  A->>DB: ST_DWithin PostGIS
  DB-->>A: Biens triés par distance
  A-->>W: JSON
  W-->>U: Liste + carte Leaflet
```

## Niveaux de confiance (trust levels)

| Niveau | Label | Condition | Badge |
|--------|-------|-----------|-------|
| **0** | Inscription | Compte OTP créé | — |
| **1** | Identité confirmée | CNI validée (`POST /verifications/identity`) | `identity_verified` |
| **2** | Bien certifié | Titre foncier validé (`POST /verifications/property`) | `certified` |
| **3** | Agence partenaire | Accréditation manuelle KongoImmo | `partner` |

```mermaid
stateDiagram-v2
  [*] --> N0: Inscription OTP
  N0 --> N1: CNI approuvée
  N1 --> N2: Titre foncier approuvé
  N2 --> N3: Accréditation agence
  note right of N1: trust_level = 1
  note right of N2: verification_badge = certified
```

> **Dev :** les vérifications sont auto-approuvées quand `OTP_MOCK !== false`.

## Flux escrow (5 étapes)

```mermaid
flowchart LR
  S1[1. Initiated<br/>Accord parties] --> S2[2. Accepted]
  S2 --> S3[3. Paid<br/>Mobile Money]
  S3 --> S4[4. Keys confirmed<br/>Séquestre 48h]
  S4 --> S5[5. Released<br/>Fonds libérés]

  style S3 fill:#FEF3E2
  style S4 fill:#EAF3DE
```

| Étape | Statut API | Action utilisateur |
|-------|------------|-------------------|
| 1 | `initiated` | Création transaction |
| 2 | `accepted` | Accord sur les termes |
| 3 | `paid` | Paiement M-Pesa / Airtel / Orange |
| 4 | `keys_confirmed` | Locataire confirme remise clés |
| 5 | `released` | Fonds versés au propriétaire (−2,5 % frais) |

> **Dev :** `POST /escrow/transactions/:id/advance` simule chaque étape sans paiement réel.

## Modules API

| Préfixe | Fichier | Rôle |
|---------|---------|------|
| `/auth` | `routes/auth.ts` | OTP, JWT |
| `/properties` | `routes/properties.ts` | CRUD, recherche, PostGIS |
| `/favorites` | `routes/favorites.ts` | Favoris utilisateur |
| `/conversations` | `routes/conversations.ts` | Messagerie |
| `/escrow/transactions` | `routes/escrow.ts` | Paiement sécurisé |
| `/verifications` | `routes/verifications.ts` | CNI, titre foncier |
| `/reports` | `routes/reports.ts` | Signalements |
| `/reviews` | `routes/reviews.ts` | Avis |
| `/dashboard` | `routes/dashboard.ts` | Propriétaire / agence |
| `/rental-contracts` | `routes/rentalContracts.ts` | Gestion locative |
| `/reports/monthly` | `routes/reportsMonthly.ts` | Rapport PDF (mock) |
| `/exchange-rate` | `routes/exchangeRate.ts` | USD/CDF |
| `/uploads` | `routes/uploads.ts` | Photos bien (stub Cloudinary) |

## Web (Next.js 14)

- **App Router** — pages `/home`, `/search`, `/trust`, `/escrow`, `/gestion`, `/agence`, `/login`
- **Auth** — contexte React + JWT localStorage
- **Carte** — Leaflet + react-leaflet sur `/search`
- **Mobile-first** — max-width 448px, navigation basse

## Mobile (Flutter)

- Prototype avec données statiques — **API non branchée** (bientôt).

## Base de données

Schéma versionné : [`docs/database/schema.sql`](database/schema.sql)

Extensions : PostGIS pour `properties.location`, enum `trust_level`, tables escrow, contrats, messages.

## Documentation associée

- [OpenAPI / Swagger](../api/openapi.yaml) — spec API + UI sur `GET /api/docs`
- [Sécurité](security.md)
- [ADR 0001 — Stack](adr/0001-stack.md)
- [ADR 0002 — Sécurité](adr/0002-security.md)
- [ADR 0003 — CI/CD](adr/0003-cicd.md)
