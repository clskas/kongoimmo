# Guide du propriétaire

Publiez votre bien, gagnez la confiance des locataires et gérez vos loyers avec KongoImmo.

## 1. Publier une annonce (5 minutes)

### Prérequis

- Compte KongoImmo (connexion OTP téléphone)
- Photos du bien *(upload complet bientôt — URLs en test)*

### Étapes

1. Connectez-vous via `/login`.
2. Depuis l'accueil, choisissez **Publier annonce** ou utilisez l'API / interface de création.
3. Renseignez :
   - **Titre** — ex. « Villa F4 — Gombe avec jardin »
   - **Type** — villa, appartement, maison, bureau, terrain…
   - **Location ou vente**
   - **Commune** — Gombe, Limete, Kintambo…
   - **Prix en USD** — le CDF est calculé automatiquement
   - **Chambres, salles de bain, surface**
   - **Équipements** — parking, gardien, groupe électrogène…
   - **Position GPS** — pour la carte

4. Publiez — votre annonce apparaît dans la recherche sous quelques secondes.

> **Astuce :** un titre clair avec la commune augmente vos contacts.

## 2. Vérifier son identité (CNI)

La vérification rassure les locataires et débloque le **niveau 1** de confiance.

1. Allez sur **Confiance** (`/trust`).
2. Soumettez une photo de votre **carte d'identité nationale (CNI)**.
3. En production, un agent KongoImmo valide sous 24–48 h.
4. En test, la validation est **automatique**.

| Avant | Après validation |
|-------|------------------|
| Niveau 0 | Niveau 1 — Identité confirmée ✓ |

## 3. Certifier un bien (titre foncier)

Pour le **niveau 2**, prouvez que vous êtes bien propriétaire :

1. Sélectionnez le bien à certifier.
2. Téléversez une copie du **titre foncier** ou document équivalent.
3. Une visite terrain peut être planifiée *(bientôt)*.
4. Badge **Certifié** affiché sur l'annonce.

Les annonces certifiées reçoivent **plus de contacts** et apparaissent dans le filtre « biens vérifiés ».

## 4. Recevoir les loyers

> **Pas encore disponible.** Le paiement sécurisé n'est **pas encore disponible** : l'application mobile n'a pas d'écran de paiement, et l'écran **Paiement sécurisé** du site (`/escrow`) n'est qu'une démonstration, sans argent réel. Pour l'instant, vous encaissez les loyers directement auprès du locataire.

### Via escrow (bientôt)

Quand le paiement sécurisé sera ouvert :

1. Le locataire lancera une transaction escrow depuis l'application.
2. Il paiera par Mobile Money — fonds bloqués chez KongoImmo.
3. Après confirmation des clés par le locataire, vous recevrez le montant **moins 2,5 %** de frais plateforme.

```mermaid
sequenceDiagram
  participant L as Locataire
  participant K as KongoImmo
  participant P as Propriétaire

  L->>K: Paiement Mobile Money
  Note over K: Séquestre 48h
  L->>K: Confirme remise clés
  K->>P: Versement loyer (−2,5%)
```

### Paiement direct

C'est le seul mode possible aujourd'hui. KongoImmo **déconseille** les paiements cash non tracés : remettez toujours un reçu signé au locataire. Dès son ouverture, privilégiez l'escrow pour le premier loyer et la caution.

## 5. Tableau de bord gestion locative

Connectez-vous et ouvrez **Gestion** (`/gestion`) :

| Indicateur | Description |
|------------|-------------|
| Revenus du mois | Loyers encaissés (contrats `paid`) |
| En attente | Paiements en retard |
| Taux d'occupation | % de biens loués |
| Biens vacants | Annonces sans locataire actif |

### Contrats locatifs

Via l'API / gestion avancée *(interface complète bientôt)* :
- Créer un contrat avec locataire, montant mensuel, dates
- Suivre le statut de paiement (`paid`, `late`, `pending`)
- Terminer un contrat en fin de bail

### Rapport mensuel

Un **rapport PDF** mensuel résume vos revenus et retards.

> **Bientôt :** téléchargement PDF réel. Actuellement : résumé JSON en test.

## Modifier ou retirer une annonce

- **Modifier** le prix, description ou statut depuis votre espace.
- **Archiver** une annonce quand le bien est loué — elle disparaît de la recherche publique.

## Bonnes pratiques Kinshasa

- Indiquez si le quartier a **courant régulier** ou groupe électrogène.
- Mentionnez la **proximité** (école, marché, axes principaux).
- Répondez vite aux messages — les locataires contactent plusieurs annonces.
- Proposez l'escrow dès la première discussion sérieuse.

---

*Agence avec plusieurs biens ? → [Guide agence](guide-agence.md)*
