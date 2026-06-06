# Guide de test local — KongoImmo

Guide pas à pas pour lancer et vérifier l’ensemble de la stack en développement sur Windows (WAMP / Docker Desktop).

## Prérequis

- **Docker Desktop** (PostgreSQL + PostGIS)
- **Node.js** 20+
- **Flutter** 3.x (optionnel, pour le mobile)

## 1. Base de données (port 5434)

À la racine du projet :

```bash
cd c:\wamp64\www\KongoImmo
docker compose up -d
```

Vérification :

```bash
docker compose ps
```

PostgreSQL écoute sur **`127.0.0.1:5434`**. Le schéma et les données de démo sont chargés automatiquement (`docs/database/schema.sql` + `seed.sql`).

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
npm test
```

Base de test : port **5435**.

### Web (Playwright E2E)

```bash
cd web
npx playwright install chromium
npm run test:e2e
```

Playwright peut démarrer API (4001) et Web (3001) automatiquement. Voir [testing.md](testing.md) pour les variables avancées.

## 8. Arrêt des services

```bash
docker compose down
```

Arrêtez les terminaux `npm run dev` (API et Web) avec `Ctrl+C`.

## Dépannage rapide

| Problème | Piste |
|----------|-------|
| Web sans biens | Vérifier API + Docker (`GET /health`, port 5434) |
| OTP refusé | Code expiré (10 min) — refaire `/auth/otp/request` |
| Mobile ne joint pas l’API | Vérifier `API_URL` et pare-feu Windows |
| Port 5434 occupé | `docker compose down` puis relancer |

Documentation complémentaire : [testing.md](testing.md) · [devsecops.md](devsecops.md)
