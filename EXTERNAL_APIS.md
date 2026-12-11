# APIs Externes — KongoImmo

> **Clés à renseigner :** copier [`config/API_KEYS.env.example`](config/API_KEYS.env.example) → `config/API_KEYS.env`  
> Checklist go-live : [`docs/PRODUCTION.md`](docs/PRODUCTION.md)

L’app est complète en **mode mock**. Seules les clés ci-dessous manquent pour la production.

## 1. Base de données
| Service | PostgreSQL (SmarterASP, sans PostGIS) |
|---|---|
| Driver | `pg` (npm) |
| Docker | `postgis/postgis:16-3.4` |
| Env | `DATABASE_URL` |
| Statut | **Actif** |

## 2. Images (Cloudinary)
| Service | Cloudinary |
|---|---|
| SDK | Aucun (URL stub) |
| Env | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_UPLOAD_PRESET` |
| Statut | **Stub** — upload local via multer, pas d'appel réel à Cloudinary |

## 3. Tuiles cartographiques (OpenStreetMap)
| Service | OpenStreetMap Tile Server |
|---|---|
| SDK | `leaflet`, `react-leaflet` (npm) |
| URL | `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png` |
| Clé | Aucune |
| Statut | **Actif** |

## 4. Polices (Google Fonts)
| Service | Google Fonts API |
|---|---|
| Web | CSS `@import` depuis `fonts.googleapis.com` |
| Mobile | Package `google_fonts` (Flutter) |
| Clé | Aucune |
| Statut | **Actif** |

## 5. Icônes (Tabler Icons)
| Service | Tabler Icons / cdnjs |
|---|---|
| Web | `@tabler/icons-react` (npm) |
| Prototype | `cdnjs.cloudflare.com` |
| Statut | **Actif** |

## 6. Documentation API
| Service | Swagger UI |
|---|---|
| SDK | `swagger-ui-express` (npm) |
| URL locale | `http://localhost:4000/api/docs` |
| Statut | **Actif** |

## 7. Authentification
| Service | JWT + OTP + PIN local |
|---|---|
| Type | OTP téléphone (1ère fois / reset) + JWT longue durée (365 j) + PIN local |
| Env | `JWT_SECRET`, `OTP_MOCK` |
| SMS | Via SerdiPay si configuré ; sinon mock — **PIN local** évite SMS à chaque ouverture |
| Session | Persistante jusqu’à déconnexion explicite |
| Statut | **Actif** |

## 8. API interne (NestJS)
| URL | `http://localhost:4000` |
|---|---|
| Web | `NEXT_PUBLIC_API_URL` (default `http://localhost:4000`) |
| Mobile | `API_URL` dans `lib/config/api_config.dart` |
| Statut | **Actif** |

## 9. WhatsApp (partage)
| Service | WhatsApp Web (deep link) |
|---|---|
| Mobile | `url_launcher` → `https://wa.me/?text=...` |
| Statut | **Actif** |

## 10. CI / Déploiement
| Service | Outil | Env/Secrets |
|---|---|---|
| GitHub Container Registry | `docker/login-action`, `docker/build-push-action` | `GITHUB_TOKEN` (automatique) |
| Déploiement SSH | `appleboy/ssh-action` | `DEPLOY_HOST`, `DEPLOY_SSH_KEY` |
| SmarterASP | FTP / Node panel | Voir `docs/DEPLOY-SMARTERASP.md` |
| Scan sécurité | `aquasecurity/trivy-action`, `gitleaks/gitleaks-action` | — |
| Smoke post-deploy | `scripts/smoke.sh` | `SMOKE_API_URL`, `SMOKE_PHONE` |
| Tests E2E | `@playwright/test` (Chromium) | — |
| Statut | **Actif (CI)** |

## 11. SerdiPay (paiement Mobile Money + OTP)
| Service | SerdiPay |
|---|---|
| Module | `api/src/serdipay/` |
| Env | `SERDIPAY_BASE_URL`, `SERDIPAY_CLIENT_ID`, `SERDIPAY_CLIENT_SECRET`, `SERDIPAY_WEBHOOK_SECRET`, `SERDIPAY_MOCK`, `SERDIPAY_SMS_PATH` |
| Paiement | `POST /serdipay/payments/initiate` + webhook `POST /serdipay/webhooks` ; branché escrow (étape paiement) et abonnements |
| OTP | `SerdipayService.sendOtp` depuis `auth/otp/request` |
| Mock | `SERDIPAY_MOCK=true` (défaut si clés absentes) — ne jamais logger les secrets |
| Statut | **Actif (mock)** — live dès clés sandbox fournies |

## 12. À intégrer (manquants)
| Service | Usage prévu |
|---|---|
| Notifications push (Firebase Cloud Messaging / OneSignal) | Notifications en temps réel |
| Cloudinary (upload réel) | Hébergement des images de biens |
| Email (SendGrid / Mailgun) | Notifications email |
| SerdiPay live | Remplacer mock avec clés production |
