# ADR 0002 — Décisions de sécurité

**Date:** 2026-06-06  
**Statut:** Accepté

## Contexte

KongoImmo traite des données personnelles (téléphone, CNI), des paiements de loyer (escrow Mobile Money) et des annonces immobilières à Kinshasa. La confiance utilisateur est centrale au produit.

## Décision

### Authentification

- **OTP par SMS** comme facteur unique (pas de mot de passe).
- **JWT HS256** signé avec `JWT_SECRET`, durée 7 jours.
- Codes OTP : 6 chiffres, expiration 10 minutes, usage unique en base.

### Autorisation

- Rôles : `seeker`, `owner`, `agency`, `admin`.
- Middleware `authMiddleware` sur toutes les routes mutantes sauf auth publique et lecture biens.
- `optionalAuth` sur `GET /properties` pour personnalisation future.

### Vérifications

- Documents identité et titre foncier soumis via URL (upload direct bientôt).
- Revue manuelle en production ; auto-approbation **uniquement** en dev (`OTP_MOCK`).

### Escrow

- Fonds simulés en dev ; intégration agrégateur Mobile Money en production.
- Avancement d'étape requiert authentification (contrôle participant à renforcer).

### Secrets et configuration

- Variables sensibles via `.env` (non versionné).
- Secret JWT par environnement ; rotation planifiée trimestrielle en production.

## Rationale

1. **OTP téléphone** — Standard en RDC où l'email est peu utilisé pour l'identité.
2. **JWT stateless** — Simple pour API + web + mobile ; refresh token différé à la v1.1.
3. **Pas de mock en prod** — `OTP_MOCK=false` et revue humaine des vérifications.

## Conséquences

- Dépendance future à un fournisseur SMS fiable (coût par OTP).
- JWT volé = session compromise jusqu'à expiration (HTTPS + durée 7j mitigent).
- Documentation sécurité : [`docs/security.md`](../security.md).

## Alternatives rejetées

| Alternative | Raison |
|-------------|--------|
| OAuth Google/Facebook | Peu adapté au marché local immobilier |
| Sessions cookies serveur | Complexité multi-clients (Flutter + web) |
| Mot de passe + OTP | Friction élevée pour utilisateurs non techniques |
