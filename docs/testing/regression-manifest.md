# Manifeste des tests de régression — KongoImmo

| ID | Fonctionnalité | Scénario | Priorité | Automatisé |
|----|----------------|----------|----------|------------|
| REG-AUTH-01 | Authentification | Demande OTP puis vérification — JWT émis | P0 | Oui |
| REG-AUTH-02 | Authentification | Code OTP invalide rejeté (401) | P0 | Oui |
| REG-AUTH-03 | Authentification | Token utilisable sur route protégée | P1 | Oui |
| REG-PROP-01 | Biens | GET /properties — liste paginée | P0 | Oui |
| REG-PROP-02 | Biens | Filtre par commune (Gombe) | P0 | Oui |
| REG-PROP-03 | Biens | Filtre par type (villa) | P1 | Oui |
| REG-PROP-04 | Biens | Filtre par budget maximum | P1 | Oui |
| REG-PROP-05 | Biens | GET /properties/:id — détail | P0 | Oui |
| REG-PROP-06 | Biens | Pagination page/limit | P1 | Oui |
| REG-PROP-07 | Biens | POST création bien (auth propriétaire) | P0 | Oui |
| REG-PROP-08 | Biens | POST sans auth — 401 | P0 | Oui |
| REG-FAV-01 | Favoris | Ajout favori (auth) | P0 | Oui |
| REG-FAV-02 | Favoris | Liste des favoris | P1 | Oui |
| REG-FAV-03 | Favoris | Suppression favori | P0 | Oui |
| REG-FAV-04 | Favoris | Accès sans token — 401 | P0 | Oui |
| REG-ESC-01 | Escrow | Création transaction (initiated) | P0 | Oui |
| REG-ESC-02 | Escrow | Parcours 5 étapes jusqu'à released | P0 | Oui |
| REG-ESC-03 | Escrow | Liste transactions utilisateur | P1 | Oui |
| REG-VER-01 | Vérifications | Soumission identité (mock approve) | P0 | Oui |
| REG-VER-02 | Vérifications | Soumission bien + badge certified | P0 | Oui |
| REG-DASH-01 | Dashboard | Propriétaire — revenus et biens | P0 | Oui |
| REG-DASH-02 | Dashboard | Agence — portefeuille Immo Congo | P0 | Oui |
| REG-DASH-03 | Dashboard | Accès sans auth — 401 | P1 | Oui |
| REG-FX-01 | Taux de change | GET /exchange-rate USD→CDF | P0 | Oui |
| REG-WEB-01 | Navigation | Splash → Home | P0 | Oui |
| REG-WEB-02 | Recherche | Page charge biens + marqueurs carte | P0 | Oui |
| REG-WEB-03 | Détail bien | Page propriété seed affichée | P0 | Oui |
| REG-WEB-04 | Connexion | Login OTP mock propriétaire | P0 | Oui |
| REG-WEB-05 | Auth | Route protégée redirige sans auth | P0 | Oui |
| REG-WEB-06 | Gestion | Dashboard propriétaire avec auth | P0 | Oui |
| REG-WEB-07 | Agence | Dashboard agence avec auth | P0 | Oui |
| REG-UNIT-01 | Validation | Schémas OTP et pagination | P1 | Oui |
| REG-UNIT-02 | Sanitize | Nettoyage téléphone et OTP | P1 | Oui |
| REG-CONV-01 | Conversations | Messagerie locataire/propriétaire | P2 | Non |
| REG-REV-01 | Avis | Création et modération avis | P2 | Non |
| REG-RPT-01 | Signalements | Signalement annonce frauduleuse | P2 | Non |
| REG-MOB-01 | Mobile Flutter | Parcours critique app native | P2 | Non |
| REG-PERF-01 | Performance | Temps réponse API < 500 ms (p95) | P2 | Non |

## Fichiers de test

| ID préfixe | Fichier |
|------------|---------|
| REG-AUTH | `api/tests/regression/auth.regression.test.ts` |
| REG-PROP | `api/tests/regression/properties.regression.test.ts` |
| REG-FAV | `api/tests/regression/favorites.regression.test.ts` |
| REG-ESC | `api/tests/regression/escrow.regression.test.ts` |
| REG-VER | `api/tests/regression/verifications.regression.test.ts` |
| REG-DASH | `api/tests/regression/dashboard.regression.test.ts` |
| REG-FX | `api/tests/regression/exchange-rate.regression.test.ts` |
| REG-UNIT | `api/tests/unit/validation.test.ts` |
| REG-WEB | `web/e2e/*.spec.ts` |
