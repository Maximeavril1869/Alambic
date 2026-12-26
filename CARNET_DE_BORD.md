# Carnet de bord d'Alambic

## 2026-12-25, version 1 : création

1. Décisions de l'auteur : les trois univers en modes, partie infinie avec sauvegarde, 60 bonus, déblocages, degrés de difficulté, iPhone et iPad, solo, sons et animations.
2. Jeu original : règles propres (contrats au choix, distillat, grande roue, tempo), bonus, textes et dessins créés pour ce projet.
3. Moteur, robot de test, équilibrage : objectifs des chapitres 3 à 6 relevés, prix des niveaux croissant.
4. Problème rencontré : une épreuve pouvait bloquer la partie (aucune main permise). Une combinaison déjà jouée est maintenant permise mais ne marque rien.
5. Mise en page corrigée sur iPhone (bonus et objets sur une ligne, calcul lisible, dix cartes en main avec épreuve).
6. Tests passés : moteur, parties complètes dans tous les univers, paquets et aux degrés 1 et 6, reprise après fermeture, parcours au clic dans Chrome en trois tailles d'écran, ouverture hors ligne.

## 2026-12-26 — 2 : plus de zoom au double appui

- Correction : un double appui zoomait l’écran sur iPhone. `touch-action: manipulation` posé sur tous les éléments, et garde sur `touchend` (le second appui est rejoué en clic).

## À faire

- Valider sur iPhone et iPad réels, sons compris.
- Ajuster la difficulté et ajouter des bonus selon les retours.
