# Guide du locataire

Ce guide vous accompagne pas à pas pour trouver un logement en toute sécurité sur KongoImmo.

## 1. Créer un compte (OTP téléphone)

KongoImmo utilise votre **numéro de téléphone** — pas de mot de passe à retenir.

1. Ouvrez l'application et allez sur **Connexion** (`/login`).
2. Entrez votre numéro au format international, par exemple : `+243900000099`.
3. Appuyez sur **Recevoir le code**.
4. Saisissez le code à 6 chiffres reçu par SMS.
5. Vous êtes connecté — votre compte est créé automatiquement.

> **En phase test :** le code peut s'afficher à l'écran ou dans la console du développeur. En production, il arrivera uniquement par SMS.

```mermaid
flowchart LR
  A[Entrer téléphone] --> B[Recevoir OTP]
  B --> C[Saisir code]
  C --> D[Compte actif]
```

## 2. Rechercher un bien

### Depuis l'accueil

- Appuyez sur **Chercher un bien** ou l'onglet **Recherche** en bas de l'écran.

### Filtres disponibles

| Filtre | Exemple |
|--------|---------|
| Commune | Gombe, Limete, Ngaliema… |
| Type | Villa, appartement, maison… |
| Budget max | En dollars (USD) |
| Chambres | Minimum souhaité |
| Biens certifiés | Uniquement les annonces vérifiées |

### Carte interactive

Sur l'écran Recherche, une **carte** montre les biens autour de vous ou autour d'un quartier. Zoomez et touchez un marqueur pour voir le détail.

### Détail d'une annonce

Chaque annonce affiche :
- Photos et description
- Prix en **USD** (et équivalent CDF)
- Commune et adresse approximative
- Badge de confiance du bien
- Note du propriétaire (si disponible)

## 3. Contacter un propriétaire

1. Sur la fiche du bien, appuyez sur **Contacter** *(via messagerie interne)*.
2. Une conversation s'ouvre — écrivez votre message (disponibilité, visite, questions).
3. Gardez les échanges **dans KongoImmo** pour votre sécurité.

> **Conseil :** Méfiez-vous si on vous demande de payer en dehors de l'application avant toute visite.

## 4. Comprendre les badges de confiance

KongoImmo affiche des **niveaux de vérification** pour vous protéger :

| Niveau | Signification | Ce que vous voyez |
|--------|---------------|-------------------|
| **0** | Compte créé | Pas encore vérifié |
| **1** | Identité confirmée | Propriétaire a validé sa CNI |
| **2** | Bien certifié | Titre foncier vérifié |
| **3** | Agence partenaire | Agence accréditée KongoImmo |

Les biens **certifiés** portent un badge vert. Privilégiez-les pour réduire les risques d'arnaque.

## 5. Payer via escrow (paiement sécurisé) — bientôt

> **Pas encore disponible.** Le paiement sécurisé n'est **pas encore disponible** : l'application mobile n'a pas d'écran de paiement, et l'écran **Paiement sécurisé** du site (`/escrow`) n'est qu'une démonstration, sans argent réel. En attendant, ne versez rien avant d'avoir visité le bien et vérifié l'identité du propriétaire, et demandez un reçu signé.

L'**escrow** (séquestre) protégera votre argent jusqu'à ce que vous ayez les clés.

### Les 5 étapes prévues

```mermaid
flowchart TD
  E1["① Accord des parties"]
  E2["② Paiement Mobile Money"]
  E3["③ Séquestre 48h — KongoImmo garde les fonds"]
  E4["④ Vous confirmez la remise des clés"]
  E5["⑤ Fonds libérés au propriétaire"]
  E1 --> E2 --> E3 --> E4 --> E5
```

| Étape | Votre action |
|-------|--------------|
| 1 | Valider le montant et les termes dans l'app |
| 2 | Payer via **M-Pesa**, **Airtel Money** ou **Orange Money** |
| 3 | Attendre — l'argent est bloqué en sécurité |
| 4 | Confirmer que vous avez reçu les clés et accès au logement |
| 5 | Les fonds sont versés au propriétaire (frais plateforme ~2,5 %) |

## 6. Signaler une arnaque

Si une annonce vous semble suspecte :

1. Allez sur **Confiance** (`/trust`).
2. Appuyez sur **Signaler une annonce suspecte**.
3. Décrivez le problème (photos volées, prix irréaliste, demande d'acompte cash…).

Notre équipe examine chaque signalement. En cas de fraude avérée, l'annonce est retirée et le compte peut être suspendu.

### Signes d'alerte courants à Kinshasa

- Prix très bas pour un quartier cher (Gombe, Ngaliema)
- Refus de visite sur place
- Demande de paiement Western Union / cash avant visite
- Photos de qualité professionnelle incohérentes avec la description

## Favoris

Appuyez sur le cœur sur une annonce pour la retrouver plus tard dans **Mes favoris** *(connecté à votre compte)*.

---

**Prochaine étape :** une fois le bien trouvé, demandez une visite via la messagerie, puis utilisez l'escrow pour le premier loyer.

*Des questions ? → [FAQ](faq.md)*
