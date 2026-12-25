# Alambic

Jeu solo de combinaisons de poker et de bonus qui se cumulent, avec des objectifs qui montent sans fin. PWA pour iPhone et iPad, hors ligne.

Jeu original, du même genre que Balatro mais sans lien avec lui : nom, univers, bonus, textes, dessins, sons, contrats et équilibrage sont propres à ce projet.

## Trois univers

| Univers | Règle propre |
|---|---|
| Alambic | Distillat : défausser prépare un bonus de Force pour la main suivante |
| Foraine | Grande roue : un tirage après chaque manche gagnée |
| Crescendo | Tempo : enchaîner des combinaisons de plus en plus fortes |

Chaque univers a 24 bonus partagés et 12 exclusifs (60 bonus différents en tout), et garde sa propre partie en cours.

## Une partie

- Chapitre = 3 contrats, sages ou osés au choix, puis une épreuve parmi 12, annoncée dès le début.
- Finir le chapitre 6 gagne la partie ; elle continue ensuite jusqu'à la défaite.
- Boutique : bonus (5 places), niveaux de combinaison, 14 objets.
- 6 paquets de départ et 6 degrés de difficulté. 28 bonus et 5 paquets se débloquent en jouant.
- Sauvegarde automatique après chaque action, tirages au sort compris : fermer et rouvrir ne change pas la suite.

## Installer

Ouvrir l'adresse GitHub Pages dans Safari, puis Partager → « Sur l'écran d'accueil ».

## Tests

```
node --test tests/moteur.test.js
node tests/robot.js 60              # équilibrage par un joueur automatique
python3 tests/e2e/parcours.py
```

Voir `ARCHITECTURE.md` et `CARNET_DE_BORD.md`.

## Licence

Tous droits réservés © Maximeavril1869. Code publié pour consultation uniquement. Voir `LICENSE`.
