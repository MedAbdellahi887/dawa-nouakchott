# Logo Dawa : guide d'utilisation

**L'idée :** le D de Dawa (« médicament ») dont le creux est la croix de pharmacie. Le nom et le métier tiennent dans une seule forme.

## Fichiers

| Fichier | Usage |
|---|---|
| `dawa-symbole.svg` | Symbole seul, tailles moyennes et grandes |
| `dawa-symbole-petit.svg` | Version renforcée pour 16 à 24 px (croix plus large, parois plus épaisses) |
| `dawa-horizontal.svg` | Symbole et mot côte à côte : en-têtes, documents |
| `dawa-empile.svg` | Symbole au-dessus du mot : formats carrés, affiches |
| `dawa-mot.svg` | Mot seul, quand le symbole apparaît déjà ailleurs |
| `dawa-symbole-mono-047857.svg` | Symbole en émeraude |
| `dawa-symbole-tuile.svg`, `dawa-horizontal-blanc.svg` | Versions blanches pour les fonds verts ou sombres |
| `favicon.svg`, `favicon.ico`, `icon-*.png`, `maskable-512.png`, `apple-touch-icon.png`, `site.webmanifest` | Icônes web (copiées dans `public/`) |
| `presentation.html`, `slides/` | Planche de présentation avec mises en situation |

Dans le site, le logo est le composant `Logo` (`src/components/Layout.tsx`), dont les tracés sont dans `src/components/marque.ts`.

## Couleurs

| Rôle | HEX | RGB |
|---|---|---|
| Émeraude (symbole, fond clair) | `#047857` | 4, 120, 87 |
| Menthe (symbole, fond sombre) | `#34D399` | 52, 211, 153 |
| Encre (mot, fond clair) | `#0F2A24` | 15, 42, 36 |
| Vert profond (panneaux) | `#065F46` | 6, 95, 70 |

Le favicon SVG passe tout seul de l'émeraude à la menthe quand le navigateur est en mode sombre. Les favicons PNG et ICO utilisent `#059669`, lisible sur les onglets clairs comme sombres.

## Typographie

Mot « Dawa » : **Lexend Bold** (licence SIL Open Font License, usage en logo autorisé), converti en tracés et rapproché à l'œil (le couple D-a resserré). Ne pas le recomposer avec une autre police.

## Zone de protection et tailles minimales

- **Zone de protection :** la largeur d'un bras de la croix tout autour du logo. Rien ne s'y place.
- **Symbole :** 16 px minimum à l'écran, avec `dawa-symbole-petit.svg` sous 24 px.
- **Logo horizontal :** 96 px de large minimum à l'écran, 25 mm à l'impression.

## Fonds autorisés

- Blanc ou fond clair du site (`#F1F7F5`) : symbole émeraude, mot encre.
- Fond sombre du site (`#0B1412`) : symbole menthe, mot clair.
- Vert profond ou émeraude : tout en blanc.
- Photo : seulement sur une zone calme et unie, en blanc ou en émeraude selon le contraste.

## À ne pas faire

- Déformer, incliner, mettre une ombre, un contour ou un dégradé.
- Remplir le creux de la croix (elle doit rester un vide qui laisse voir le fond).
- Changer les couleurs en dehors de celles ci-dessus, ou mettre la croix en rouge.
- Recomposer le mot dans une autre police ou changer l'espacement des lettres.
- Placer le symbole émeraude sur un fond vert : passer en blanc.

## Reste à faire

- Recherche de marques déposées (non faite : une base de logos ne remplace pas une vraie recherche).
