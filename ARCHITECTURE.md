# Architecture d'Alambic

Application web statique : HTML, CSS et JavaScript classique, sans compilation ni bibliothèque. Elle n'utilise pas le noyau commun des autres jeux, fait pour plusieurs joueurs.

| Fichier | Rôle |
|---|---|
| `contenu.js` | données : univers, combinaisons, bonus, objets, épreuves, paquets, degrés |
| `moteur.js` | règles pures, testables sous Node : calcul, manches, boutique, déblocages |
| `vue.js` | écrans, animation, sons, sauvegarde |
| `style.css` | mise en page et les trois ambiances (`body.u0`, `u1`, `u2`) |
| `index.html` | structure et `APP_VERSION` |
| `sw.js` | cache hors ligne ; `VERSION` identique à `APP_VERSION` ; n'efface que les caches `alambic-v*` |
| `tests/robot.js` | joueur automatique pour les tests et l'équilibrage |

## Ajouter un bonus

Une ligne dans `B` (`contenu.js`) suffit : `u` univers, `r` rareté, `n` nom, `e` dessin, `t` texte, `d` condition de déblocage, et un ou plusieurs crochets :

- pendant le calcul : `main`, `carte` (carte qui compte), `hors` (carte jouée hors combinaison), `garde` (carte restée en main), `rep` (répétitions) ;
- événements : `joue`, `def`, `fin`, `niveau`, `objet`, `relance`, `achat`, `chance` ;
- `mod` : réglages passifs (mains, défausses, taille de main, etc.). `b.x` est la mémoire du bonus, affichée par `{x}`.

## État

`G` est un objet JSON complet : cartes, paquet, bonus, objets, or, graine du hasard (`s`), et `G.R` pour la manche. Phases : `contrat` → `manche` → `gain` → `boutique` → `contrat`…, ou `over`. `act(G, coup)` renvoie `false` sans rien changer si le coup est interdit. Une main jouée renvoie aussi le journal du calcul, que `vue.js` anime ; l'état est déjà sauvegardé quand l'animation commence.

Score = points × Force. Ordre : base, distillat ou tempo, cartes de gauche à droite, cartes hors combinaison, cartes gardées, puis bonus de gauche à droite.

## Équilibrage

`OBJ` et `objectif` dans `moteur.js`. Le robot, qui choisit la meilleure main immédiate mais achète sans stratégie, finit le chapitre 6 dans 10 à 35 % des parties selon l'univers et les bonus ouverts. Le prix d'un niveau augmente avec le niveau, sinon monter toujours la Paire dominait.

## Données locales

`alambic_partie_0`, `_1`, `_2` (une partie par univers), `alambic_profil_v1` (compteurs, déblocages, degrés), `alambic_reglages_v1`. Changer `v` dans `nouvelle` et `charge` si le format de partie change.

## Identité visuelle

Mode sombre uniquement. Alambic : vert nuit et cuivre. Foraine : violet et ampoules jaunes. Crescendo : bordeaux et ivoire. Bonus en médaillons ronds, familles de cartes dessinées pour chaque univers. Haut d'écran : réglage de Plan du jour.

## Tactile

Pas de zoom au double appui : style et garde dans le `<head>` de chaque page.
