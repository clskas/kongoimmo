# Identité visuelle KongoImmo

## Icône de l'application (choix : proposition A « Monogramme »)
Un K dont le haut forme un toit, or `#E8A23A` sur vert profond `#16261E`.

Sources dans [`icon/`](icon/) (SVG modifiables + PNG 1024 px) :

| Fichier | Usage |
|---------|-------|
| `kongoimmo-icon` | Icône arrondie : logo in-app, favicon, PWA |
| `kongoimmo-icon-square` | Carré plein sans transparence : App Store, Play Store, icône Android classique, apple-touch-icon |
| `kongoimmo-foreground` | Symbole seul (zone sûre) : premier plan de l'icône adaptative Android (fond `#16261E`) |
| `kongoimmo-maskable` | PWA « maskable » |

Régénérer les icônes mobiles après modification : `cd mobile && dart run flutter_launcher_icons`.

Les autres pistes étudiées sont dans [`icon-proposals/`](icon-proposals/).
