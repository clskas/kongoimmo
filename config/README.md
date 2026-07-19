# Clés API externes — KongoImmo

## Fichier à remplir

1. Copier [`API_KEYS.env.example`](./API_KEYS.env.example) → **`API_KEYS.env`**
2. Renseigner les valeurs (SerdiPay, Cloudinary, JWT, `DATABASE_URL`, …)
3. **Ne jamais committer** `API_KEYS.env` (déjà dans `.gitignore`)

## Statut actuel

L’application est **fonctionnelle en mode mock** (OTP, SerdiPay, upload local).
En production, seuls les secrets du fichier ci-dessus manquent pour passer en live.

| Bloc | Obligatoire au go-live | Mock OK en démo |
|------|------------------------|-----------------|
| `DATABASE_URL` | Oui | Docker local |
| `JWT_SECRET` | Oui | Dev secret |
| `OTP_MOCK=false` + SMS | Oui (SMS) | `true` |
| SerdiPay | Oui (paiements) | `SERDIPAY_MOCK=true` |
| Cloudinary | Recommandé | Upload disque |
| Push / Email | Non (phase 2) | — |

Détail des services : [`../EXTERNAL_APIS.md`](../EXTERNAL_APIS.md)  
Déploiement SmarterASP : [`../docs/DEPLOY-SMARTERASP.md`](../docs/DEPLOY-SMARTERASP.md)
