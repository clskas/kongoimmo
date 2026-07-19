# Prêt production — KongoImmo

Inspiré des apps immobilières RDC / Afrique (Jumia House, Expat-Dakar, Property24) :
double affichage **USD + FC**, OTP rare + PIN, offline léger, chat, escrow Mobile Money.

## Ce qui est terminé (mock OK)

- [x] Auth OTP + PIN local + session longue
- [x] Biens, recherche, nearby Haversine (sans PostGIS)
- [x] Favoris, comparaison, messagerie temps réel
- [x] Escrow / abonnements / admin web
- [x] Double devise USD + CDF (FC)
- [x] Cache offline mobile + file d’attente chat
- [x] CI security → quality → regression → deploy → smoke
- [x] Seed E2E `npm run seed:e2e`
- [x] Icône app + checklists stores

## Ce qui attend seulement vos clés

Remplir [`config/API_KEYS.env.example`](../config/API_KEYS.env.example) → `config/API_KEYS.env` :

1. Postgres SmarterASP (`DATABASE_URL`)
2. `JWT_SECRET`
3. SerdiPay (`SERDIPAY_*`, `SERDIPAY_MOCK=false`)
4. Cloudinary (images)
5. `OTP_MOCK=false` pour SMS réels

## Test local mock (avant prod)

```bash
docker compose up -d          # Postgres :5436
cd api && npm ci && npm run db:migrate && npm run seed:e2e && npm run dev
cd web && npm ci && npm run dev
# Mobile : flutter run (API_URL=http://10.0.2.2:4000 ou IP LAN)
```

Téléphones seed : `+243900000001` owner · `003` seeker · `005` admin · `006` agency  
OTP : renvoyé dans la réponse JSON si `OTP_MOCK=true`.

## Hors scope immédiat (phase 2)

- Push FCM / OneSignal
- Email transactionnel
- Soumission Play Store / App Store (builds prêts, compte développeur requis)
