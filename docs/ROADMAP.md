# Roadmap — perfectionnement KongoImmo

Propositions après audit (priorisées). À implémenter selon le go-live SmarterASP.

## Déjà corrigé (ce commit)

- JWT unique HTTP + WebSocket ; `JWT_SECRET` obligatoire en prod
- SSL Postgres soft pour SmarterASP (`sslmode=require`)
- OTP mock désactivé par défaut en production
- Double `client.release()` (admin / abonnements / SerdiPay)
- CORS média cross-origin (`/uploads`) + fail-fast `CORS_ORIGINS`
- `/health` vérifie PostgreSQL
- Web : erreurs réseau, login, loading fiche bien, `error.tsx`, PWA cache v2
- Deploy FTP standalone → `node server.js`

## Fonctionnalités recommandées (prochaines)

| Priorité | Fonctionnalité | Valeur métier RDC |
|----------|----------------|-------------------|
| **A** | Recherche par carte + rayon Haversine (filtre UI) | Trouver un bien près du travail / école |
| **A** | Notifications push (web + mobile FCM) | Visite, paiement escrow, nouveau message |
| **A** | Galerie médias dans le flux de publication | Photos/vidéos dès la création d’annonce |
| **B** | Signature électronique contrats (déjà partiel) + PDF | Confiance propriétaire / locataire |
| **B** | Estimation prix communale (historique + m²) | Aide à la négociation |
| **B** | Mode hors-ligne enrichi (annonces favorites sync) | Réseaux intermittents |
| **B** | Multi-agences / équipes (rôles agent) | Agences Kinshasa / Lubumbashi |
| **C** | Tour virtuel 360° ou lien Matterport | Différenciation premium |
| **C** | Score anti-fraude (signalements + badge) | Réduire les arnaques |
| **C** | WhatsApp Business API (templates) | Canal dominant en RDC |
| **C** | Analytics propriétaire (vues, favoris, conversion) | ROI des annonces |

## Dette technique (P2)

- Remplacer tous les `return { error }` HTTP 200 par exceptions Nest
- CDN / Cloudinary pour vidéos (disque SmarterASP limité)
- Tests e2e Playwright sur parcours OTP → publish → media
- i18n complète sur les nouveaux écrans (médias, PWA)

## Test déploiement auto

1. Panel SmarterASP : lier GitHub sur `afrisofttest` (root `web`) **ou**
2. Secrets GitHub + `SMARTERASP_DEPLOY=true` → workflow FTP
3. Push `main` → vérifier Actions + URL `afrisofttech-001-site2.btempurl.com`
