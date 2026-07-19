# Checklist publication stores — KongoImmo (Flutter)

Soumission **manuelle** après builds release (hors automatisation CI).

## Android (Play Store)

- [ ] `applicationId` / package name final (`com.afrisoft.kongoimmo` ou équivalent)
- [ ] Keystore release + `key.properties` (jamais committer le keystore)
- [ ] Icônes adaptive (mipmap) + feature graphic
- [ ] Privacy policy URL publique
- [ ] Permissions déclarées (localisation, caméra, stockage) justifiées
- [ ] `flutter build appbundle --release`
- [ ] Compte Google Play Console + listing FR (titre, description courte/longue, captures)
- [ ] Contenu : classification PEGI / public cible, Data safety form
- [ ] Test interne → closed → production

## iOS (App Store)

- [ ] Bundle ID Apple Developer
- [ ] Certificats + provisioning profiles
- [ ] Icônes 1024×1024, screenshots iPhone
- [ ] Privacy Nutrition Labels + usage strings (`NSLocation…`, `NSCamera…`)
- [ ] `flutter build ipa --release`
- [ ] App Store Connect listing FR
- [ ] TestFlight puis soumission review

## Config API prod

- [ ] `API_URL` pointe vers l’API SmarterASP / prod
- [ ] OTP réel (SerdiPay SMS) ou canal SMS alternatif
- [ ] Deep links / universal links si messagerie ou partage

## Hors scope CI

Les builds Android/iOS peuvent être produits en local ou CI artifact ; **la soumission Play/App Store reste manuelle**.
