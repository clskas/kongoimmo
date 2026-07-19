# Guide de test local — KongoImmo

Guide pas à pas pour lancer et vérifier l’ensemble de la stack en développement sur Windows (WAMP / Docker Desktop).

## Prérequis

- **Docker Desktop** (PostgreSQL + PostGIS)
- **Node.js** 20+
- **Flutter** 3.x (optionnel, pour le mobile)

## 1. Base de données (port 5436)

À la racine du projet :

```bash
cd c:\wamp64\www\KongoImmo
docker compose up -d
```

Vérification :

```bash
docker compose ps
```

PostgreSQL écoute sur **`127.0.0.1:5436`**. Le schéma et les données de démo sont chargés automatiquement (`docs/database/schema.sql` + `seed.sql`).

## 2. API (port 4000)

```bash
cd api
cp .env.example .env   # une seule fois
npm install
npm run dev
```

| URL | Description |
|-----|-------------|
| http://localhost:4000/health | Santé de l’API |
| http://localhost:4000/api/docs | Swagger / OpenAPI |

## 3. Web Next.js (port 3000)

Dans un **second terminal** :

```bash
cd web
cp .env.example .env.local   # une seule fois
npm install
npm run dev
```

App : **http://localhost:3000**

## 4. Pages à tester manuellement

| Page | URL |
|------|-----|
| Splash (logo) | http://localhost:3000/splash |
| Accueil | http://localhost:3000/home |
| Recherche + carte | http://localhost:3000/search |
| Connexion OTP | http://localhost:3000/login |
| Gestion (protégé) | http://localhost:3000/gestion |
| Agence (protégé) | http://localhost:3000/agence |
| Aide | http://localhost:3000/aide |
| Swagger API | http://localhost:4000/api/docs |

**Contrôles visuels :** favicon et logo KongoImmo dans la barre du haut (TopBar) et sur la page splash.

## 5. Authentification OTP (mode dev)

Avec `OTP_MOCK=true` (défaut dans `api/.env`), le code OTP est renvoyé dans la réponse JSON et affiché dans la console API.

### Téléphones seed (déjà en base)

| Téléphone | Rôle | Nom |
|-----------|------|-----|
| `+243900000001` | Propriétaire | Jean Kabila |
| `+243900000002` | Propriétaire | Marie Ngalula |
| `+243900000003` | Chercheur | Paul Kasongo |
| `+243900000004` | Chercheur | Anne Mbuyi |
| `+243900000005` | Admin | Admin KongoImmo |
| `+243900000006` | Agence | Immo Congo SARL |

### Exemple curl

```bash
curl -X POST http://localhost:4000/auth/otp/request ^
  -H "Content-Type: application/json" ^
  -d "{\"phone\":\"+243900000001\"}"
```

Copiez le champ `"mock"` de la réponse, puis :

```bash
curl -X POST http://localhost:4000/auth/otp/verify ^
  -H "Content-Type: application/json" ^
  -d "{\"phone\":\"+243900000001\",\"code\":\"XXXXXX\"}"
```

Sur le web : http://localhost:3000/login — saisissez le même numéro et le code reçu.

Pour un numéro **non seed** (ex. `+243900000099`), l’OTP fonctionne aussi ; un compte est créé à la première connexion.

## 6. Mobile Flutter

```bash
cd mobile
flutter pub get
flutter run --dart-define=API_URL=http://10.0.2.2:4000
```

| Contexte | `API_URL` |
|----------|-----------|
| Émulateur Android | `http://10.0.2.2:4000` |
| Appareil physique (même réseau) | `http://<IP-LAN-PC>:4000` |
| iOS Simulator | `http://127.0.0.1:4000` |

Vérifiez le logo sur l’écran splash et dans la barre d’app bar de l’accueil.

**Icône du lanceur :** générée dans `mobile/android/app/src/main/res/mipmap-*` (config `flutter_launcher_icons` dans `pubspec.yaml`). Après changement d’icône, relancez `dart run flutter_launcher_icons` puis **réinstallez** l’app (`flutter run` sur l’appareil cible) — le simple hot reload ne met pas à jour l’icône du tiroir.

Exemple appareil physique :

```bash
cd mobile
flutter run -d R3CN70C59KF --dart-define=API_URL=http://<IP-LAN-PC>:4000
```

## 7. Tests de régression (optionnel)

### API (Jest)

```bash
docker compose --profile test up -d postgres-test
cd api
npm run test:db:init
npm run test:ci
```

Base de test : port **5435**.

## 8. Matrice US — démo locale (juillet 2026)

| Epic | Stories | Statut démo locale |
|------|---------|--------------------|
| EPIC 1 Recherche | US-01…04 | **OK** — filtres, carte, USD/CDF |
| EPIC 1 suite | US-05 favoris | **OK** (alertes push : mock / non livré) |
| EPIC 1 suite | US-06 offline | **OK (partiel)** — cache biens/messages + file d’attente chat |
| EPIC 2 Annonces | US-07…11 | **OK** — publier / stats vues |
| EPIC 3 Confiance | US-12…16 | **OK (mock)** — auto-approve si `OTP_MOCK=true` |
| EPIC 4 Escrow | US-17…19 | **OK (simulé)** — 5 étapes sans Mobile Money réel |
| EPIC 4 suite | US-20 PDF / US-21 litige | **Partiel / KO** |
| EPIC 5 Gestion | US-22, 24, 26 | **OK** — dashboards, contrats |
| EPIC 5 suite | US-23 rappels / US-25 vacance | **Partiel** |
| EPIC 6 Comms | US-27, 28, 30 | **OK** — chat, visites, FAQ (lingala partiel) |
| EPIC 6 suite | US-29 WhatsApp support | **Partiel** — partage WA OK, support dédié non |

**Mocks assumés en local :** SMS OTP, Cloudinary (upload disque), Mobile Money, auto-approbation vérifications.

**Stack locale :** Postgres `5436` · API Nest `4000` · Web `3000` · `OTP_MOCK=true` · `SERDIPAY_MOCK=true`.

## 8b. Seed E2E (données mock riches)

Après migrations :

```bash
cd api
npm run db:migrate
npm run seed:e2e
```

Charge utilisateurs tous rôles, biens Kinshasa (`lat`/`lng`), plans, abonnements, escrow, contrats, pubs, signalements (`docs/database/seed-e2e.sql`).

Téléphones : `+243900000001` owner … `005` admin … `006` agency.

## 9. Arrêt des services

```bash
docker compose down
```

Arrêtez les terminaux `npm run dev` (API et Web) avec `Ctrl+C`.

## Dépannage rapide

| Problème | Piste |
|----------|-------|
| Web sans biens | Vérifier API + Docker (`GET /health`, port 5436) |
| OTP refusé | Code expiré (10 min) — refaire `/auth/otp/request` |
| Mobile ne joint pas l’API | Vérifier `API_URL` et pare-feu Windows |
| Port 5436 occupé | `docker compose down` puis relancer |
| `nest start --watch` dist incomplet | `npx tsc -p tsconfig.json` puis `node dist/main.js` |

Documentation complémentaire : [testing.md](testing.md) · [devsecops.md](devsecops.md)
