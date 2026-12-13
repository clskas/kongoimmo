# Foire aux questions (FAQ)

Réponses aux questions les plus fréquentes sur KongoImmo à Kinshasa.

## Compte et connexion

### Comment me connecter sans mot de passe ?

Entrez votre numéro de téléphone (+243…), recevez un code SMS à 6 chiffres, saisissez-le. C'est tout.

### Je n'ai pas reçu le code OTP

- Vérifiez le format du numéro (+243…).
- Attendez 1–2 minutes (réseau congesté).
- Demandez un nouveau code après expiration (10 min).
- **En test :** le code peut s'afficher à l'écran.

### Puis-je changer mon numéro de téléphone ?

🔜 **Bientôt** — contactez le support pour l'instant.

---

## Paiements et escrow

### Puis-je payer mon loyer dans KongoImmo ?

Pas encore. Le paiement sécurisé n'est **pas encore disponible** : l'application mobile n'a pas d'écran de paiement, et l'écran **Paiement sécurisé** du site (`/escrow`) n'est qu'une démonstration, sans argent réel. Aujourd'hui, KongoImmo sert à trouver un bien, vérifier l'annonce et échanger avec le propriétaire ; le paiement se règle directement entre vous.

### C'est quoi l'escrow ?

C'est le **compte séquestre** prévu : l'argent du locataire sera bloqué chez KongoImmo jusqu'à ce qu'il confirme avoir reçu les clés. Ensuite seulement, le propriétaire sera payé.

### Quels Mobile Money sont acceptés ?

**Prévu :** M-Pesa (Vodacom), Airtel Money, Orange Money.

> **Aujourd'hui :** aucun paiement Mobile Money réel n'est encore possible dans KongoImmo.

### Quels sont les frais ?

Prévu : environ **2,5 %** sur les transactions escrow réussies, quand le paiement sera ouvert. Pas de frais pour consulter les annonces.

### Puis-je payer en cash ?

En attendant le paiement sécurisé, le paiement se fait hors de l'application. Ne versez rien avant d'avoir visité le bien et vérifié l'identité du propriétaire, et demandez toujours un reçu signé. Le cash n'offre aucune protection en cas de litige.

---

## Devises USD et CDF

### Pourquoi les prix sont en dollars ?

À Kinshasa, beaucoup de loyers sont négociés en **USD**. KongoImmo affiche les deux devises.

### Comment est calculé le CDF ?

Le taux **USD → CDF** provient de la Banque Centrale du Congo (BCC). Exemple courant : **~2 800 CDF pour 1 USD**.

> **En test :** taux fixe mock. En production : mise à jour quotidienne.

### Puis-je payer en francs congolais via Mobile Money ?

Ce sera possible quand le paiement sécurisé sera ouvert : le montant en CDF sera affiché au moment du paiement.

---

## Arnaques et sécurité

### Comment repérer une fausse annonce ?

- Prix anormalement bas pour Gombe ou Ngaliema
- Propriétaire refuse toute visite
- Demande d'acompte avant visite (Western Union, cash)
- Photos trop parfaites ou incohérentes
- Pas de badge de vérification

### Comment signaler ?

Écran **Confiance** → **Signaler une annonce suspecte**, ou décrivez le cas au support.

### Que fait KongoImmo après un signalement ?

Notre équipe examine le dossier. Si fraude avérée : retrait de l'annonce, suspension du compte, signalement aux autorités si nécessaire.

---

## Communes et quartiers (Kinshasa)

### Quelles communes sont couvertes ?

KongoImmo couvre **toute la ville de Kinshasa**. Communes les plus actives :

| Commune | Profil typique |
|---------|----------------|
| **Gombe** | Centre-ville, bureaux, résidences haut standing |
| **Ngaliema** | Résidentiel, ambassades, villas |
| **Limete** | Mixte, bon rapport qualité-prix |
| **Kintambo** | Résidentiel populaire |
| **Masina** | Grand marché locatif |
| **Bandalungwa** | Dense, loyers accessibles |
| **Mont-Ngafula** | Université, extension |

Utilisez le filtre **Commune** dans Recherche ou la **carte** pour explorer.

### L'application fonctionne-t-elle hors Kinshasa ?

La plateforme est pensée pour Kinshasa en priorité. Lubumbashi et autres villes : **bientôt**.

---

## Application mobile

### Y a-t-il une application Android ?

Oui, une app **Flutter** est en développement. Elle affiche encore des données de démonstration — **connexion API bientôt**.

### Puis-je utiliser le site sur mon téléphone ?

Oui ! Le site web est **mobile-first** — ouvrez-le dans Chrome ou Firefox sur Android.

---

## Propriétaires et agences

### Combien coûte de publier une annonce ?

Publication de base : **gratuite** en v0.1. Options premium agence : nous contacter.

### Combien de temps pour certifier mon bien ?

24–48 h ouvrées en production. Instantané en environnement test.

### Je suis une agence — comment devenir partenaire ?

Voir le [Guide agence](guide-agence.md) — accréditation manuelle par l'équipe KongoImmo.

---

## Technique / support

### Le site affiche « Impossible de charger »

Vérifiez votre connexion internet. En développement local, l'API doit tourner sur le port 4000.

### Qui contacter ?

- **support@kongoimmo.local** — utilisateurs *(bientôt)*
- **agences@kongoimmo.local** — agences *(bientôt)*

---

*Retour → [Index des guides](README.md)*
