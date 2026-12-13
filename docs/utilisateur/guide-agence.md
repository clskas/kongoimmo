# Guide agence immobilière

KongoImmo Pro pour les agences qui gèrent un portefeuille de biens à Kinshasa.

## 1. Compte Agence Pro

### Différence avec un compte propriétaire

| | Propriétaire | Agence Pro |
|---|--------------|------------|
| Biens | Quelques annonces personnelles | Portefeuille multi-biens |
| Badge | Niveau 2 max (bien certifié) | **Niveau 3 — Partenaire** |
| Dashboard | `/gestion` | `/agence` |
| Visibilité | Standard | Mise en avant partenaire |

### Obtenir le statut agence

1. Créez un compte avec OTP (`/login`).
2. Contactez KongoImmo pour l'**accréditation agence** *(processus manuel en v0.1)* :
   - Nom de la société
   - Numéro d'agrément / licence
   - Pièce d'identité du responsable
3. Une fois validé, votre compte passe au **niveau 3** et le dashboard agence affiche vos vraies données.

> **Phase test :** si vous n'êtes pas encore enregistré comme agence, l'écran `/agence` affiche des **données de démonstration** (Immo Congo SARL).

## 2. Gérer un portefeuille multi-biens

### Publier pour le compte de clients

- Chaque bien peut être lié à votre profil agence (`agency_id` en base).
- Publiez avec le type, commune, prix USD et GPS comme un propriétaire.
- Les biens apparaissent sous votre marque agence.

### Organisation recommandée

```mermaid
flowchart TB
  AG[Agence Pro] --> B1[Bien 1 — Gombe]
  AG --> B2[Bien 2 — Limete]
  AG --> B3[Bien 3 — Ngaliema]
  B1 --> C1[Contrat locatif]
  B2 --> C2[Contrat locatif]
```

- Un **contrat locatif** par location active
- Statuts de paiement centralisés dans le dashboard
- Certifications titre foncier par bien (niveau 2)

### Équipe

> **Bientôt :** comptes multi-utilisateurs (agents junior / senior) sous une même agence.

## 3. Rapports et statistiques

Ouvrez **Agence** (`/agence`) après connexion :

| Métrique | Description |
|----------|-------------|
| Portefeuille | Nombre total de biens gérés |
| Transactions du mois | Locations / ventes conclues |
| Revenus mensuels USD | Commissions et loyers trackés |
| Note clients | Moyenne des avis reçus |
| Palier partenaire | Bronze / Argent / Or |

### Biens récents

Liste des dernières annonces avec commune, prix et badge de certification.

### Rapport mensuel PDF

Comme pour les propriétaires, un rapport consolidé est disponible via l'API.

> **Bientôt :** export PDF et envoi automatique par email.

## Avantages partenaire Or / Argent / Bronze

| Palier | Avantages *(progressifs)* |
|--------|---------------------------|
| Bronze | Badge partenaire, listing standard |
| Argent | Priorité recherche, support dédié |
| Or | Mise en avant accueil, statistiques avancées |

*(Détails commerciaux — contact commercial KongoImmo)*

## Escrow et commissions

> **Pas encore disponible.** Le paiement sécurisé n'est pas encore ouvert : l'écran du site n'est qu'une démonstration, sans argent réel.

- Les transactions escrow de vos clients passeront par le même flux en 5 étapes.
- Frais plateforme prévus : **~2,5 %** sur les paiements escrow.
- Réconciliation mensuelle via le dashboard.

## Support agence

- Email : **agences@kongoimmo.local** *(bientôt)*
- Délai de réponse cible : 4 h ouvrées à Kinshasa

---

*Retour à l'index → [Guides utilisateur](README.md)*
