# Publication Google Play & App Store — KongoImmo (Flutter)

Identifiant d'application (Android + iOS) : **`com.afrisoft.kongoimmo`** — ne plus le changer après
la première publication.

## Déjà prêt dans le code

- [x] `applicationId` / bundle ID définitifs (plus de `com.example`)
- [x] Nom affiché « KongoImmo » (Android + iOS)
- [x] Signature release Android via `android/key.properties` (modèle : `android/key.properties.example`)
- [x] HTTP en clair interdit en release (autorisé seulement en debug pour l'API locale)
- [x] Permissions Android réduites au strict nécessaire (Internet + caméra) — Photo Picker pour la galerie
- [x] Projet iOS généré (`mobile/ios`), iPhone uniquement, portrait, iOS 13+
- [x] Textes d'autorisation iOS (caméra, photos, micro) + `ITSAppUsesNonExemptEncryption=false`
- [x] Icônes Android + iOS (sans transparence) générées depuis `assets/images/kongoimmologo.png`
- [x] **Suppression de compte dans l'app** (Profil → Supprimer mon compte) + page web `/suppression-compte`
- [x] **Politique de confidentialité** publique : `/confidentialite`
- [x] URL API de production par défaut en release (`https://kongoimmo-api.afri-soft.com`, surchargeable par `--dart-define=API_URL=…`)
- [x] **Publication automatique** : chaque push sur `main` qui modifie `mobile/` et dont tous les tests passent
      publie sur Google Play (piste `PLAY_TRACK`, `alpha` par défaut, à passer à `production` après les 14 jours de test fermé) et envoie sur TestFlight (soumission à la review Apple depuis App Store Connect) (voir [CI-CD.md](CI-CD.md#publication-automatique-sur-les-stores)).
      Ce guide ne concerne plus que la **première** publication, manuelle.

## Avant la soumission — à faire par vous

### Comptes
- [ ] **Google Play Console** : 25 USD une fois — compte *Organisation* (D-U-N-S requis, gratuit) recommandé :
      un compte personnel récent doit faire un **test fermé de 14 jours avec 12 testeurs** avant la production.
- [ ] **Apple Developer Program** : 99 USD/an — compte *Organisation* (D-U-N-S) pour afficher « Afrisoft » comme vendeur.

### Android
1. Créer la clé d'upload (une fois, à sauvegarder dans un coffre) :
   ```powershell
   keytool -genkey -v -keystore C:\keys\kongoimmo-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload
   ```
2. Copier `android/key.properties.example` → `android/key.properties` et remplir.
3. Construire :
   ```powershell
   cd mobile; flutter build appbundle --release --dart-define=API_URL=https://kongoimmo-api.afri-soft.com --dart-define=WEB_URL=https://kongoimmo.afri-soft.com
   ```
   (Sur cette machine, si Gradle échoue avec *Unable to establish loopback connection* :
   `$env:JAVA_TOOL_OPTIONS="-Djdk.net.unixdomain.tmpdir=C:/tmp/jdk-uds"` avant le build.)
4. Play Console → créer l'app → activer **Play App Signing** → piste **Test interne** → importer `app-release.aab`.
5. Fiche : titre (30 car.), description courte (80) / longue (4000) en FR, icône 512×512, bannière 1024×500,
   au moins 2 captures téléphone.
6. **Data safety** : téléphone, nom, photos/vidéos, messages, historique d'achats (escrow) ; chiffré en transit ;
   suppression possible → URL `https://kongoimmo.afri-soft.com/suppression-compte`.
7. Classification du contenu (questionnaire IARC), public cible 18+, catégorie *Maison et habitat*,
   déclaration « Application financière » : **oui** (paiements Mobile Money via SerdiPay).
8. Test interne → test fermé → production (déploiement progressif 10 % → 100 %).

### iOS (sans Mac : runner macOS GitHub Actions)
1. ✅ App ID `com.afrisoft.kongoimmo` enregistré et app créée dans App Store Connect (SKU `kongoimmo`,
   identifiant Apple **6846702487**, langue principale français).
2. App Store Connect → Utilisateurs et accès → Intégrations → **Clés API d'équipe** : clé rôle **Admin**
   (la signature « cloud » crée elle-même certificat de distribution et profil App Store).
3. GitHub, environnement `mobile-release` : secrets `ASC_KEY_P8` (contenu complet du `.p8`) et `ASC_KEY_ID` ;
   variables `ASC_ISSUER_ID` et `APPLE_TEAM_ID`. Le job « iOS → TestFlight » de `mobile-release.yml`
   construit, signe et envoie l'IPA ; lançable à la main (Actions → Mobile release, case iOS).
4. TestFlight : tester sur iPhone réel (OTP, publication avec photo, messagerie, paiement).
5. ✅ Fiche préparée (textes : [`design/store/appstore/fiche-fr.md`](../design/store/appstore/fiche-fr.md),
   captures iPhone 6,3" / 6,5" / 6,9" dans `design/store/appstore/`). Rappel d'origine : captures, description, mots-clés, URL support,
   URL confidentialité `https://kongoimmo.afri-soft.com/confidentialite`.
6. **App Privacy** (étiquettes) : mêmes données que Data safety, « non utilisées pour le suivi ».
7. **Compte de démonstration pour la review Apple** : la connexion se fait par SMS — fournir un numéro de test
   dont l'OTP est fixe, sinon rejet garanti (guideline 2.1). Voir « Compte de review » ci-dessous.
8. Soumettre. Délai habituel : 24–48 h.

### Compte de review (Apple + Google)
Les relecteurs ne reçoivent pas de SMS congolais. Sur le serveur, dans `.env` :
`REVIEW_PHONE=+243000000000` et `REVIEW_OTP=<6 chiffres>`, puis `docker compose up -d api`.
Ce numéro reçoit toujours ce code (aucun SMS envoyé). Indiquer numéro + code dans les « Notes pour la
review » (Apple) et « Accès à l'application » (Google). **Vider ces variables après validation.**

## Points de rejet fréquents à vérifier
- Paiements : les loyers / ventes immobilières via Mobile Money sont des **biens physiques** → autorisés
  hors achat intégré. Mais les **abonnements Agence Pro / mise en avant d'annonces** sont des services
  numériques : sur iOS ils devraient passer par l'**achat intégré Apple** (guideline 3.1.1) ou ne pas être
  vendables dans l'app iOS (gestion uniquement sur le web).
- Contenu généré par les utilisateurs (annonces, messages, avis) : il faut signaler + bloquer un utilisateur
  et une modération réactive (guideline 1.2) — fait : signalement, modération admin, et menu
  « Bloquer cet utilisateur » / « Signaler » dans chaque conversation (app et site).
- L'app doit être utilisable sans plantage hors connexion (cache présent).
