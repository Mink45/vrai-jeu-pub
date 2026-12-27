# Le vrai jeu de la pub

Quatre jeux d'arcade en 3D, sans publicité, pour iPhone, iPad et ordinateur : Course, Tir, Ferme et Montagne.

## Jouer
- **En ligne** : ouvre l'adresse GitHub Pages du dépôt. Après la première ouverture, le jeu marche sans réseau.
- **Sur l'écran d'accueil (iPhone, iPad)** : dans Safari, Partager, puis « Sur l'écran d'accueil ».
- **Sur ordinateur, sans serveur** : télécharge le dossier et double-clique sur `index.html`.

La progression est gardée sur chaque appareil.

## Fichiers
- `logic.js`, `shoot.js`, `farm.js`, `mount.js` : règles des jeux, sans affichage.
- `scene.js`, `shootview.js`, `farmview.js`, `mountview.js`, `items.js` : affichage 3D.
- `game.js` : menus, sauvegarde, sons, commandes.
- `sw.js` : fonctionnement hors ligne. À chaque modification du jeu, change `VERSION` dans ce fichier.

Bibliothèque three.js et polices Lilita One et Nunito : voir les fichiers LICENCE.
