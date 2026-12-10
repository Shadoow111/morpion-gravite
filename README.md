# Morpion Gravité

Un morpion sans colonnes : les pions tombent dans une cuve, roulent et s'empilent librement, seuls les bords du plateau les retiennent. Le premier joueur qui fait se toucher **5 de ses pions** (réglable) gagne.

**Jouer :** https://shadoow111.github.io/morpion-gravite/

## Parties et salon

En ouvrant le jeu, on choisit de **créer une partie** ou d'en **rejoindre** une avec son code. Le créateur reçoit un lien à partager : l'ouvrir fait entrer directement dans sa partie.

- L'hôte est le seul à régler la partie (plateau, victoire, pouvoirs, nombre de joueurs).
- Le nombre de joueurs ajoute ou retire des places. Les places se remplissent dans l'ordre d'arrivée ; ceux qui arrivent quand tout est pris deviennent spectateurs et regardent sans pouvoir jouer.
- L'hôte fait passer quelqu'un de joueur à spectateur et inversement (glisser-déposer ou boutons), et peut exclure ou bannir.
- Pendant la partie, l'hôte peut aussi exclure un joueur en cliquant sur sa pastille (ou via le bouton Salon) : ses pions restent, son tour est sauté.
- L'ordre de passage est tiré au sort au lancement de chaque partie, puis reste le même tour après tour.
- Un chat texte (bulle 💬) relie tous les participants, joueurs comme spectateurs. Le pseudo de l'hôte est souligné.
- Une place peut aussi être jouée par un bot ou par quelqu'un sur l'écran de l'hôte.
- Mot de passe facultatif (aucun par défaut), demandé avant d'entrer.

## Ce qu'il y a dedans

- De 1 joueur (contre un bot) à 8 joueurs, humains ou bots, sur le même écran ou **en ligne** (lien d'invitation, connexion pair-à-pair).
- Plateau réglable (8 × 6 par défaut, bien plus grand si on veut : les pions rétrécissent à l'écran), avec des tailles et un nombre de pions conseillés selon le nombre de joueurs.
- Bots en trois niveaux : facile, moyen ou difficile (réglé par l'hôte).
- Pseudo et couleur de chaque joueur, nombre de pions pour gagner, victoire « qui se touchent » ou « alignés ».
- Zoom à la molette ou avec les boutons, déplacement par clic droit glissé.
- **Boîtes à pouvoir** : fais tomber un pion dessus pour gagner un pouvoir au hasard. Elles apparaissent au hasard : l'hôte règle leur fréquence de « jamais » à « à chaque tour ». Chaque pouvoir s'active ou se désactive avant la partie. Les pouvoirs s'utilisent pendant son tour, avant de lâcher son pion.

| Pouvoir | Effet |
|---|---|
| 🔄 Échange | Deux pions de joueurs différents échangent leur couleur |
| 💣 Bombe | Le prochain lâcher est une bombe qui écarte les pions |
| 🧹 Suppression | Retire un pion du plateau |
| 🛡️ Invulnérable | Protégé des pouvoirs des autres pendant 2 tours |
| ✌️ Double coup | Deux pions d'affilée |
| ⏭️ Passe ton tour | Un joueur saute son prochain tour |
| 🎈 Hélium | Un pion s'envole et sort par le haut, si le poids au-dessus le permet. Sur un pion collant, ou collé à un collant, tout le tas collé s'envole d'un bloc |
| 🏀 Rebond | Le prochain pion des adversaires rebondit |
| 🍯 Collant | Ton prochain pion se fige au premier contact et reste collant : tout pion qui le touche y reste collé |
| 👻 Pion fantôme | Simule ton lâcher (clic droit ou touche S) et montre où il atterrira |
| 🍔 Gros pion | Prochain pion × 1,5 |
| 🤏 Rétrécir | Prochain pion d'un joueur × 0,5 |
| 🔭 Dézoom | Vue dézoomée au maximum et écran flou chez les autres pendant un tour |
| 🤢 Nausée | Le plateau ondule chez les autres pendant un tour |
| 🌑 Ténèbres | Les autres ne voient que la lueur des pions pendant un tour |
| 🎨 Daltonien | Un joueur voit tous les pions avec une couleur et un logo au hasard pendant un tour |

## Panneau de triche (tests)

Un joueur dont le pseudo est exactement **admin** voit en partie un bouton **🛠 Triche** : se donner un pouvoir, jouer à la place d'un autre joueur ou d'un bot, changer les réglages en direct (gravité, adhérence, victoire, boîtes, pouvoirs), forcer la fin du tour, faire apparaître une boîte, et deux farces. Le badge 🛠 à côté d'un pseudo montre à tout le monde qui y a accès. L'hôte vérifie le pseudo avant d'appliquer chaque action.

## Lancer en local

Aucune installation : ouvre `index.html` dans un navigateur, ou sers le dossier (`python -m http.server`). Le jeu en ligne a besoin d'une connexion internet (PeerJS).

## Technique

HTML, CSS et JavaScript sans dépendance de build. Moteur physique maison (cercles, impulsions, frottement), déterministe pour que le pion fantôme tombe exactement où le vrai tombera. En ligne, l'hôte fait tourner la partie et envoie l'état aux invités.
