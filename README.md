# Kijou

Quarante-six jeux multijoueurs dans le navigateur, sans installation ni compte : entre amis, avec des inconnus ou contre des bots.

**Jouer :** https://shadoow111.github.io/kijou/

**Appli Android :** [kijou.apk](https://shadoow111.github.io/kijou/app/kijou.apk) (Android 8 ou plus). Elle affiche le site en plein écran : chaque mise à jour du site arrive toute seule dans l'appli.

## Deux façons de jouer

- **Partie rapide** : clique sur un jeu. On rejoint la salle publique (ou on l'ouvre), et la partie démarre seule après un compte à rebours dès qu'il y a assez de monde. Réglages par défaut, non modifiables. Le compteur d'une vignette montre les joueurs en attente sur le nombre de places.
- **Partie privée** : « Créer une partie », puis partage le lien ou le code (mot de passe facultatif). L'hôte clique sur un jeu, règle la partie, glisse les pseudos d'une équipe à l'autre ou vers les spectateurs, puis lance. Tout le monde le suit d'un jeu à l'autre. Il peut rendre muet, exclure ou bannir. Il peut aussi lancer un **tournoi** : cinq jeux choisis dans l'ordre (le même peut revenir), parmi ceux qui conviennent au nombre de joueurs.

Les places libres sont jouées par des bots, dont l'hôte peut choisir le niveau un par un. En équipe, il choisit aussi le nombre d'équipes (jusqu'à 4 : rouge, bleu, vert, jaune). Les touches sont affichées en jeu ; Échap permet de les changer, et les flèches doublent toujours ZQSD. Sur téléphone, des boutons apparaissent à l'écran.

À la fin d'une partie : **revanche** et **rediffusion**. Le chat a des réactions rapides et des notifications visibles pendant le jeu.

### En groupe

- **L'hôte peut partir** : il choisit qui prend la suite, ou laisse le bouton « Claim » au premier volontaire. La partie continue, scores compris. S'il disparaît sans prévenir, « Claim » est proposé aux autres après quelques secondes.
- **Page rechargée, connexion coupée** : chacun retrouve sa place, l'hôte aussi. Un bot ne joue à la place d'un absent qu'au bout de 8 secondes.
- **Vote du prochain jeu** et **mode salon** (la partie sur l'ordinateur, les téléphones en manettes) : deux cases à cocher par l'hôte dans la boîte de sa partie.
- **QR code** pour rejoindre une partie.
- **Profil** : victoires et jeux favoris (l'étoile des vignettes les met en haut de la liste). Pas d'inscription : il est gardé dans le navigateur, et passe sur un autre appareil par un lien ou un QR code.

## Les jeux

Puissance 4 sans colonnes, Puissance 4, Tetris (un seul puits chacun son tour, ou en duel avec un puits chacun), Pac-Man (chasse ou Infection), Riposte (tir 3D), Chars, Escadre Stellaire (par vagues, ou sans fin avec améliorations et record), Parmi nous (rôle caché), Bowling, Docteur barjo, La Bataille du Potager (cartes en temps réel, 1 contre 1 ou 2 contre 2, deck au choix), et aussi : mini-golf, palet, bataille navale mobile, serpents, raquettes, taupes, Le Mot de Trop, couteaux, toupies, Qui se cache ?, fléchettes, Phrases à Trous (humour adulte), A boule clicker (avec un mode solo et une sauvegarde par code).

Et depuis la deuxième fournée : Grand Prix du Salon (karts), Cave à Pétards, Coup de Peinture, Le Sol est en Lave, Foot de Poche, Patates en Guerre (artillerie), Pictionnary (dessine et devine), Question Express (quiz), Dactylo Turbo, Paires Cachées, Échecs, Retourne-Jetons (reversi), Huit Américain, Cinq Dés.

Troisième fournée : Le Téléphone Dessiné, Sur la Même Longueur, Le Grand Bluff, Petit Bac, La Patate Chaude, Cache-Objets (vue 2D ou 3D ; bibliothèque, restaurant, école, entrepôt, supermarché, musée, maison hantée ; la tenue des chercheurs change avec le lieu), et deux jeux en coopération, Cuisine en Folie (dix cuisines à enchaîner, chacune avec sa carte et ses pièges, collisions réglables) et Le Sous-Marin. Puis le Poker (Texas Hold’em sans limite) et Arène de Murs (pions et murs, à deux ou à quatre, cases spéciales en option), et Le Pendu (une lettre chacun son tour, 12 thèmes, seul ou jusqu'à 8 ; ou un joueur écrit le mot et les autres le devinent), et le Mastermind (chacun son plateau, même code pour tous, choisi par le jeu ou composé par un joueur).

Ensuite quatre jeux de société : Loup-garou (4 à 18 joueurs ; mode Classique à 28 cartes, ou Lune Rousse avec six personnages inédits et quatre scénarios ; l'hôte les fait glisser entre « En jeu » et « Pas en jeu », composition conseillée selon le nombre de joueurs, points de règle discutés en réglages), Love Letter (autour d'une table, la carte se pioche), Codenames (1 289 mots) et Time's Up (trois manches ; à distance avec un pantin ou en vocal, ou côte à côte dans la même pièce). La barre de recherche de l'accueil retrouve un jeu malgré une faute de frappe.

À jouer seul aussi : contre-la-montre du Grand Prix du Salon (fantôme du meilleur tour, classement derrière le bouton podium) et problèmes d'échecs (mats en 1, 2 ou 3 coups). Au Pictionnary, au Pendu et au Petit Bac, l'hôte peut écrire ses mots ou ses catégories.

Dans Riposte, chacun choisit sa tenue dans le salon (16, une différente par joueur). Tenues : `js/jeux/riposte-skins.js` ; leurs images se refont avec `node tests/tenues.js`.

Vingt autres jeux ont aussi des skins à choisir dans le salon (motifs, chapeaux, vaisseaux, marteaux, couleurs, dégradés). Le corps garde la couleur du joueur, ou celle de l'équipe. Tout est dessiné dans `js/skins.js`.

L’accueil se filtre par catégorie (action, réflexion, soirée, à deux…).

## Riposte

Six modes : chacun pour soi, équipes, contrôle de zone en solo ou en équipe, capture du drapeau, course à l'armement. Cinq cartes (le port, l'étang, le building et son toit, les ruelles, l'ancien port) et trois cartes réservées au drapeau. Tir à la tête ×1,5, lance-roquettes, lance patate (tir en cloche, 58 PV à bout portant jusqu'à 100 de très loin, ×1,5 à la tête, 4 s de recharge), bonus rares, temps de recharge réglable, 2 s d'invulnérabilité à la réapparition.

## Éditeur de carte

Bouton « Éditeur de carte » de l'accueil, hors partie. Huit jeux : mini-golf (jusqu'à 9 trous), Grand Prix du Salon, Riposte, Chars, Pac-Man, Cache-Objets, Cave à Pétards et Patates en Guerre. Outils à gauche, carte au centre, réglages et liste de contrôle à droite. Étangs, sable et circuit se dessinent à main levée. « Essayer » lance la carte contre des bots.

« Enregistrer » télécharge un fichier `.json`, seulement si la carte est complète et jouable (trou accessible, départ de chaque équipe, zone ou drapeaux, circuit sans morceaux superposés…). Ce fichier se rouvre dans l'éditeur, ou dans le salon avec « Map personnalisée » ; les invités reçoivent la carte de l'hôte. Une carte à 4 équipes se joue à 2 ou 3 (les départs en trop sont ignorés), jamais l'inverse. Les tours sur un circuit personnalisé ne comptent pas dans les records.

Format, nettoyage et règles : `js/cartes-perso.js`. Écran : `js/editeur.js`.

« Partager » donne un lien qui contient toute la carte. **L'éditeur de mots**, au même endroit, prépare des listes (un mot ou une phrase par ligne) pour Codenames, Time's Up, le Pendu et Pictionnary : fichier texte ou lien, puis « Ajouter une liste » dans les réglages du jeu. À droite de l'éditeur, un clic désactive la liste pour un jeu. Ces mots sortent de temps en temps parmi ceux du jeu, quelle que soit la taille des listes.

## Puissance 4 sans colonnes

Les pions tombent dans une cuve, roulent et s'empilent librement. Le premier qui fait se toucher **5 de ses pions** (réglable) gagne.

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

## Panneau admin et triche

- Dans tous les jeux, le code **↑ ↑ ↓ ↓ ← → ← →** (clavier ou croix tactile) débloque le bouton 🛠 jusqu'à la fermeture de la page, pour tous les jeux.
- Le panneau modifie les réglages en direct, taille du plateau comprise (la partie en cours est gardée : pions, murs, bateaux et cartes restent en place), même en partie rapide, et peut forcer la fin de la partie : le meilleur score gagne, sinon égalité.
- Triches de Riposte, toutes décochées au départ : voir à travers les murs, kill aura, sans recharge, invincible, vol, fantôme.
- Puissance 4 sans colonnes : se donner un pouvoir, jouer à la place d'un autre, changer les réglages, faire apparaître une boîte, et deux farces. Le pseudo « admin » ne donne plus aucun accès.

## Lancer et tester en local

Sers le dossier avec `python3 -m http.server 8123`, puis ouvre http://127.0.0.1:8123. Le jeu en ligne a besoin d'internet (PeerJS).

- `node tests/simuler.js [jeu…]` : des bots jouent chaque jeu jusqu'au bout.
- `node tests/cartes.js [jeu…]` : cartes personnalisées, règles de l'éditeur et fichiers abîmés.
- `node tests/etat.js [jeu…]` : chaque partie est figée en route puis rouverte, comme chez un nouvel hôte.
- `node tests/mots.js` : listes de mots mêlées à celles des jeux.
- `node tests/hote.js transmettre`, `claim`, `brutal`, `recharge`, `invite`, `salon`, `publique` ou `morpion` : changements d'hôte et reconnexions.
- `node tests/groupe.js profil`, `vote`, `salon` ou `liens` : profil, vote, mode salon, liens de partage.
- `node tests/visuel.js <dossier> [jeu…]` : une capture par jeu.
- `node tests/fantome.js` : l’hébergeur d’une partie publique disparaît brutalement, les autres se retrouvent.
- `node tests/reseau.js prive`, `public`, `jeux <jeu…>`, `actions 1` à `actions 7`, `tournoi`, `revanche`, `records`, `listes` ou `carte <fichier>` : plusieurs navigateurs en vrai réseau.

## Appli Android

`android/construire.sh <version>` fabrique et signe `app/kijou.apk` et écrit `app/version.txt`, `app/version.json`, que l'appli consulte pour proposer et installer une nouvelle enveloppe (nouveautés dans `android/nouveautes.txt`). À relancer seulement si le dossier `android/` change. Essai dans un émulateur : `gh workflow run essai-appli.yml`.

## Technique

HTML, CSS et JavaScript sans compilation. L'hôte fait tourner la partie et n'envoie à chacun que ce qu'il a le droit de voir ; si l'hôte part, la partie s'arrête. Moteur commun dans `js/arcade.js`, un fichier par jeu dans `js/jeux/`, catalogue et réglages dans `js/games-list.js`, réseau et annuaire des joueurs dans `js/net.js`, tournoi dans `js/tournoi.js`, rediffusion dans `js/rejeu.js`.

Le classement des karts (`js/records.js`) n'est stocké sur aucun serveur : les navigateurs des visiteurs se le recopient. Il survit tant qu'un navigateur le garde, et un tricheur décidé pourrait le falsifier.

## Licence

[PolyForm Noncommercial 1.0.0](LICENSE.md) : tu peux utiliser Kijou pour toi, le partager et le modifier gratuitement, à deux conditions.

- **Aucun usage commercial** : ni vente, ni publicité, ni intégration dans un produit ou un service payant.
- **Toujours me créditer** : garde le fichier de licence et la mention « Kijou, créé par Shadoow111 » avec un lien vers https://github.com/Shadoow111/kijou, même dans une version modifiée.

Les composants d'autres auteurs gardent leur propre licence, indiquée dans le même fichier. Pour un autre usage, demande-moi d'abord.
