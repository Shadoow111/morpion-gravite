/* Question Express : les questions, rangées par style.
   Une ligne : question | bonne réponse | trois mauvaises | remarque affichée après la réponse (facultative). */
(function () {
  'use strict';
  const T = `# Culture générale
Quelle est la capitale de l’Australie ?|Canberra|Sydney|Melbourne|Perth
Combien de côtés a un hexagone ?|6|5|7|8
Quelle planète est la plus grande du système solaire ?|Jupiter|Saturne|Neptune|la Terre
Qui a peint La Joconde ?|Léonard de Vinci|Michel-Ange|Raphaël|Botticelli
Quel est le symbole chimique de l’or ?|Au|Ag|Or|Fe
En quelle année a débuté la Révolution française ?|1789|1799|1776|1815
Quel animal est le plus grand du monde ?|la baleine bleue|l’éléphant d’Afrique|le requin-baleine|la girafe
Combien de cœurs a une pieuvre ?|3|1|2|8
Quelle est la capitale du Canada ?|Ottawa|Toronto|Montréal|Vancouver
Qui a écrit Les Misérables ?|Victor Hugo|Émile Zola|Gustave Flaubert|Honoré de Balzac
Quel pays a la forme d’une botte ?|l’Italie|la Grèce|le Portugal|la Norvège
Combien y a-t-il de touches sur un piano standard ?|88|76|92|100
Quel gaz les plantes absorbent-elles pour la photosynthèse ?|le dioxyde de carbone|l’oxygène|l’azote|l’hélium
Quel est l’océan le plus vaste ?|le Pacifique|l’Atlantique|l’Indien|l’Arctique
Dans quel pays se trouve le Machu Picchu ?|le Pérou|le Chili|la Bolivie|le Mexique
Combien de joueurs une équipe de foot aligne-t-elle ?|11|10|9|12
Quelle est la monnaie du Japon ?|le yen|le won|le yuan|le baht
Quel organe pompe le sang ?|le cœur|le foie|le poumon|le rein
Quel est l’animal terrestre le plus rapide ?|le guépard|le lion|l’antilope|le lévrier
En quelle année l’homme a-t-il marché sur la Lune ?|1969|1959|1972|1965
Quel est le plus long fleuve de France ?|la Loire|la Seine|le Rhône|la Garonne
Qui a composé La Flûte enchantée ?|Mozart|Beethoven|Bach|Chopin
Combien de zéros y a-t-il dans un milliard ?|9|6|12|8
De quelle couleur est l’émeraude ?|verte|rouge|bleue|violette
Quelle ville a accueilli les Jeux olympiques d’été 2024 ?|Paris|Tokyo|Los Angeles|Londres
Quel instrument mesure la température ?|le thermomètre|le baromètre|l’anémomètre|l’hygromètre
Combien de dents a normalement un adulte ?|32|28|30|36
Quel est le métal liquide à température ambiante ?|le mercure|le plomb|l’étain|le zinc
Quelle est la capitale du Brésil ?|Brasilia|Rio de Janeiro|São Paulo|Salvador
Quel écrivain a créé Sherlock Holmes ?|Arthur Conan Doyle|Agatha Christie|Edgar Allan Poe|Jules Verne
Quel pays a offert la statue de la Liberté aux États-Unis ?|la France|le Royaume-Uni|l’Italie|l’Espagne
Combien font 7 × 8 ?|56|54|64|49
Quel est le plus petit pays du monde ?|le Vatican|Monaco|Saint-Marin|Malte
Comment appelle-t-on le petit du sanglier ?|le marcassin|le faon|le levraut|le chevreau
Dans quelle ville se trouve le Colisée ?|Rome|Athènes|Naples|Milan
Quel est le sommet le plus haut d’Europe occidentale ?|le mont Blanc|le Cervin|l’Aneto|l’Etna
Combien de cordes a un violon ?|4|5|6|3
Quelle langue parle-t-on au Brésil ?|le portugais|l’espagnol|le brésilien|le français
Quel oiseau ne vole pas ?|le manchot|le martinet|l’albatros|la cigogne
Quel empereur a été couronné en 1804 ?|Napoléon Ier|Napoléon III|Charlemagne|Louis XVIII
Quelle planète est surnommée la planète rouge ?|Mars|Vénus|Mercure|Jupiter
Combien de minutes dure une journée ?|1 440|1 240|1 640|2 400
Quel fruit est l’ingrédient principal du guacamole ?|l’avocat|le citron vert|la mangue|la tomate
Quelle mer borde Marseille ?|la Méditerranée|la mer du Nord|la Manche|l’Adriatique
Quel est l’os le plus long du corps humain ?|le fémur|le tibia|l’humérus|le radius
Quel peintre s’est coupé une partie de l’oreille ?|Vincent van Gogh|Claude Monet|Pablo Picasso|Paul Cézanne
Quelle est la capitale de la Turquie ?|Ankara|Istanbul|Izmir|Antalya
Combien de pattes a une araignée ?|8|6|10|12
À quelle température l’eau bout-elle au niveau de la mer ?|100 °C|90 °C|110 °C|120 °C
Quel scientifique a formulé la relativité générale ?|Albert Einstein|Isaac Newton|Galilée|Niels Bohr
Quel est le plus grand désert chaud du monde ?|le Sahara|le Gobi|le Kalahari|l’Atacama
Quelle pièce d’échecs se déplace en L ?|le cavalier|le fou|la tour|la dame
Quel mur célèbre est tombé en 1989 ?|le mur de Berlin|le mur d’Hadrien|la Grande Muraille|le mur de l’Atlantique
Combien de couleurs compte-t-on d’habitude dans l’arc-en-ciel ?|7|5|6|8
Quelle est la capitale de la Suisse ?|Berne|Zurich|Genève|Lausanne
Quel animal produit la soie ?|le bombyx|la coccinelle|l’abeille|la cigale
Dans quel sport marque-t-on des essais ?|le rugby|le handball|le hockey|le volley
Quel est l’élément chimique de symbole K ?|le potassium|le krypton|le calcium|le phosphore
Quelle femme a reçu deux prix Nobel ?|Marie Curie|Rosalind Franklin|Ada Lovelace|Simone Veil
Combien d’États comptent les États-Unis ?|50|48|52|51
Quel fromage est traditionnel dans la tartiflette ?|le reblochon|le comté|le roquefort|le brie
Quelle ville est surnommée la Ville rose ?|Toulouse|Bordeaux|Montpellier|Nice
Quel est le premier nombre premier ?|2|1|3|0
Quel os protège le cerveau ?|le crâne|le sternum|la rotule|le bassin
Quelle est la plus grande île du monde ?|le Groenland|Madagascar|la Nouvelle-Guinée|Bornéo
Dans quelle ville est née la pizza margherita ?|Naples|Rome|Florence|Venise
Quel est le jour le plus long de l’année dans l’hémisphère Nord ?|vers le 21 juin|vers le 21 mars|vers le 1er août|vers le 21 décembre
Quelle étoile est la plus proche de la Terre ?|le Soleil|Proxima du Centaure|Sirius|l’étoile polaire
Combien de cases a un échiquier ?|64|81|100|49
Quel roi était surnommé le Roi-Soleil ?|Louis XIV|Louis XVI|Henri IV|François Ier
Quel est l’ingrédient de base du houmous ?|le pois chiche|la lentille|la fève|le haricot rouge
Quel pays a remporté la Coupe du monde de football 2018 ?|la France|la Croatie|l’Allemagne|le Brésil
Quelle est la capitale du Maroc ?|Rabat|Casablanca|Marrakech|Fès
Comment s’appelle la peur des araignées ?|l’arachnophobie|la claustrophobie|l’agoraphobie|l’acrophobie
Quel arbre donne les glands ?|le chêne|le hêtre|le châtaignier|le platane
Combien de bits y a-t-il dans un octet ?|8|4|16|10
# Animaux zinzins
De quelle forme sont les crottes du wombat ?|en cubes|en étoiles|en spirales|en cœurs|Pratique : elles ne roulent pas.
Combien de cerveaux dit-on qu’une pieuvre possède ?|9|1|3|27|Un central et un par bras. Et elle perd quand même ses clés.
Que font les loutres de mer pour ne pas dériver en dormant ?|elles se tiennent la patte|elles jettent l’ancre|elles mordent un rocher|elles dorment debout
Quel animal peut dormir debout ?|le cheval|la tortue|le hérisson|le crocodile|Comme toi en cours.
Comment les manchots Adélie séduisent-ils leur moitié ?|en offrant un caillou|en chantant du jazz|en faisant la roue|en creusant un trou|Une bague, mais version caillou.
Quel animal a les empreintes digitales les plus proches des nôtres ?|le koala|le chimpanzé|le raton laveur|le panda|Le suspect parfait pour un cambriolage d’eucalyptus.
De quelle couleur est la langue de la girafe ?|bleu-noir|vert pomme|orange|rose fluo
Pourquoi les flamants roses sont-ils roses ?|à cause de ce qu’ils mangent|à cause des coups de soleil|par timidité|à cause de l’eau salée|Des crevettes et des algues pleines de colorant.
Combien d’estomacs dit-on que la vache possède ?|4|1|2|7|En vrai, un seul, en quatre compartiments. Le rêve au buffet.
Quel animal peut survivre dans le vide spatial ?|le tardigrade|le cafard|le homard|le hamster
Quel mammifère pond des œufs ?|l’ornithorynque|le castor|la chauve-souris|le lamantin|Bec de canard, queue de castor : un projet rendu à la dernière minute.
Quelle est la vitesse approximative d’un paresseux au sol ?|moins de 1 km/h|10 km/h|25 km/h|40 km/h|Il descend de l’arbre environ une fois par semaine. Pour les toilettes.
Chez les hippocampes, qui porte les bébés ?|le mâle|la femelle|une nounou crevette|personne
Que fait l’opossum quand il a très peur ?|il fait le mort|il se gonfle|il change de couleur|il appelle sa mère
Comment appelle-t-on un groupe de corbeaux en anglais ?|a murder|a party|a choir|a meeting|Littéralement « un meurtre ». Ambiance.
Quel animal a la plus forte pression sanguine ?|la girafe|la souris|le lion|le dauphin|Il faut bien monter jusque là-haut.
Que peut faire la salamandre axolotl ?|faire repousser ses pattes|cracher du feu|voler sur 10 mètres|vivre 300 ans
Avec quoi le papillon goûte-t-il ?|avec ses pattes|avec ses ailes|avec ses yeux|avec ses oreilles|Imagine marcher pieds nus dans une pizza.
Combien d’yeux ont la plupart des araignées ?|8|2|4|100
Quel animal dort presque 20 heures par jour ?|le koala|la girafe|l’éléphant|le cheval|Un modèle à suivre.
Quel son fait la girafe la nuit ?|elle fredonne|elle miaule|elle aboie|elle siffle
Avec quoi le homard goûte-t-il sa nourriture ?|ses pattes|sa queue|ses yeux|une petite cuillère
Quel oiseau peut voler en arrière ?|le colibri|la pie|le hibou|le pigeon
Que se passe-t-il si un âne et un zèbre ont un petit ?|un zébrâne|un âzèbre|un zanzibar|un code-barres|Le nom existe vraiment.
Quel animal rit quand on le chatouille ?|le rat|le crabe|la carpe|le lézard|Mais à une fréquence trop aiguë pour nos oreilles.
Quel est le cri du renard ?|il glapit|il ricane|il barrit|il blatère
Quel animal blatère ?|le chameau|le blaireau|le canard|le beau-frère
Quel animal barrit ?|l’éléphant|le barman|l’ours|le bison
Comment s’appelle la femelle du sanglier ?|la laie|la sanglière|la truite|la hase
Que fait la grenouille des bois d’Alaska en hiver ?|elle gèle puis dégèle|elle part au Mexique|elle tricote|elle devient rouge|Le cœur s’arrête, puis repart au printemps. Tranquille.
# Pièges et logique
Quel mois a 28 jours ?|tous|février|aucun|ça dépend des années|Ils en ont tous au moins 28.
Qu’est-ce qui est le plus lourd : un kilo de plumes ou un kilo de plomb ?|pareil|le plomb|les plumes|ça dépend du vent
Un avion s’écrase pile sur une frontière. Où enterre-t-on les survivants ?|nulle part|dans leur pays|sur la frontière|dans le pays le plus proche|Ils sont vivants. Laisse-les tranquilles.
Tu doubles le deuxième dans une course. Tu es…|deuxième|premier|troisième|disqualifié
Le père de Toto a trois fils : Riri, Fifi et…|Toto|Loulou|Donald|Picsou
Combien d’animaux de chaque espèce Moïse a-t-il pris dans l’arche ?|aucun|2|7|1|C’était Noé.
Que devient un bonnet rouge plongé dans la mer Noire ?|mouillé|noir|violet|bleu
Tu as une allumette, une bougie et un poêle. Qu’allumes-tu en premier ?|l’allumette|la bougie|le poêle|la lumière
Un coq pond un œuf sur le toit. De quel côté tombe-t-il ?|aucun, un coq ne pond pas|à gauche|à droite|sur la tête du fermier
Quel mot est toujours mal écrit dans le dictionnaire ?|mal|anticonstitutionnellement|orthographe|dictionnaire
Combien de fois peut-on retirer 1 de 10 ?|une seule fois|10 fois|9 fois|à l’infini|Après, tu retires 1 de 9.
Il y a 3 pommes, tu en prends 2. Combien en as-tu ?|2|1|3|0
Un train électrique roule vers le nord. Où va la fumée ?|il n’y en a pas|au sud|au nord|vers le haut
Un escargot monte 3 m le jour et glisse de 2 m la nuit. Combien de jours pour sortir d’un puits de 5 m ?|3|5|4|2|Le 3e jour il part de 2 m et atteint les 5 m.
Qu’est-ce qui appartient à toi mais que les autres utilisent plus que toi ?|ton prénom|ton téléphone|ta brosse à dents|ton lit
Qu’est-ce qui monte et descend sans bouger ?|l’escalier|l’ascenseur|la marée|le yoyo
Plus il y en a, moins on y voit. Qu’est-ce que c’est ?|l’obscurité|les lunettes|les fenêtres|les bougies
Combien font la moitié de 2 + 2 ?|3|2|4|1|La moitié de 2, plus 2. Oui, c’est mesquin.
Un médecin te donne 3 cachets, un toutes les demi-heures. Combien de temps durent-ils ?|1 heure|1 h 30|2 heures|3 heures
Quelle lettre vient ensuite : L, M, M, J, V, S… ?|D|T|M|L|Lundi, mardi, mercredi…
Quelle lettre vient ensuite : U, D, T, Q, C… ?|S|H|N|D|Un, deux, trois, quatre, cinq… six.
Combien de fois le chiffre 9 apparaît-il de 1 à 100 ?|20|10|11|19|Avec 9, 19, 29… mais aussi 90 à 99.
Si 5 chats attrapent 5 souris en 5 minutes, combien de temps faut-il à 100 chats pour 100 souris ?|5 minutes|100 minutes|20 minutes|1 minute
Une batte et une balle coûtent 1,10 €. La batte coûte 1 € de plus que la balle. Prix de la balle ?|0,05 €|0,10 €|0,15 €|1 €
Un nénuphar double de surface chaque jour et couvre le lac en 30 jours. Quand en couvre-t-il la moitié ?|le 29e jour|le 15e jour|le 10e jour|le 20e jour
Combien de trous a une paille, selon les mathématiciens ?|1|2|0|3|Un seul trou, très long. Les amis se disputent encore.
Quelle est la bonne réponse à cette question ?|celle-ci|celle-là|l’autre|celle d’à côté
De quelle couleur est le cheval blanc d’Henri IV ?|blanc|gris|marron|on ne sait plus
Qu’est-ce qui a des dents mais ne mord pas ?|le peigne|le requin|le crocodile|la grand-mère
Qu’est-ce qui a un cou mais pas de tête ?|la bouteille|le poulet|la girafe|le chewing-gum
# Blagues de cour de récré
Que dit une imprimante dans l’eau ?|« J’ai papier ! »|« Bip bip ! »|« À l’encre ! »|« Je bulle ! »
Quel est le comble pour un électricien ?|ne pas être au courant|perdre le fil de l’eau|avoir une ampoule au frigo|dormir au soleil
Que fait une fraise sur un cheval ?|tagada, tagada|de la confiture|elle rougit|elle tombe
Quel est le sport préféré des insectes ?|le cricket|la mouche-ball|le criquetton|le ver-tennis
Pourquoi les plongeurs plongent-ils en arrière ?|sinon ils tombent dans le bateau|pour faire joli|pour surprendre les poissons|parce qu’ils sont timides
Que dit un citron policier ?|« Plus un zeste ! »|« Pressez-vous ! »|« Vos papiers, orange ! »|« Je suis amer ! »
Quel est le comble pour un jardinier ?|raconter des salades|aimer la pluie|avoir un chat|manger des frites
Comment appelle-t-on un chat tombé dans un pot de peinture le jour de Noël ?|un chat-peint de Noël|un chat-mouillé|un arc-en-chat|un pot-minet
Que dit un escargot sur le dos d’une tortue ?|« Yahou, ça va vite ! »|« On est arrivés ? »|« Tu baves ! »|« Belle maison ! »
Quel est le comble pour un horloger ?|ne pas voir le temps passer|avoir deux montres|être chauve|aimer les coucous
Que dit un parapluie à un autre ?|« Tu me couvres ? »|« Ferme-la ! »|« Tu es trempé »|« Quel vent ! »
Pourquoi les squelettes ne se battent-ils jamais ?|ils n’ont pas les tripes|ils sont trop maigres|ils ont peur du noir|ils sont en vacances
Que dit une chaussure qui a froid ?|rien, une chaussure ne parle pas|« Mets-moi une chaussette ! »|« Je suis à plat ! »|« Lace-moi tranquille ! »
Quel est le fruit le plus aimé des profs d’histoire ?|les dattes|les pommes|les figues|les kiwis
Quel animal a toujours la gueule de bois ?|le pic-vert|le bouc|le poisson|le castor en vacances
Quel est l’animal le plus connecté ?|le porc USB|la souris verte|le wifi-bou|le chat-t
Que prend un fantôme au petit-déjeuner ?|un drap de lait|un café noir|des céréales hantées|des œufs brouillard
Que dit un vampire en quittant sa victime ?|« Merci beau-cou ! »|« À la prochaine lune ! »|« Quel sang-gêne ! »|« Bonne nuit ! »
Quel est le comble pour un dentiste ?|habiter dans un palais|avoir peur des ponts|manger une couronne|aimer les racines carrées
Quelle est la princesse aux lèvres gercées ?|Labello au bois dormant|Blanche-Gerce|Cendrillon les lèvres|Raipon-sèche
Pourquoi le livre de maths est-il triste ?|il a trop de problèmes|il est tout seul|personne ne le lit|il a perdu ses pages
Que se disent deux murs qui discutent ?|« On se retrouve au coin »|« Tu m’épaules ? »|« Quel plafond ! »|« Je me sens briqué »
Quel est le comble pour un avion ?|avoir un antivol|avoir le vertige|perdre son steward|manger des nuages
Que dit zéro à huit ?|« Jolie ceinture ! »|« T’es double ! »|« Tu as grossi ! »|« On fait 88 ? »
Quel super-héros donne l’heure le plus vite ?|Speed-heure-man|Bat-montre|Super-minute|Iron-midi
Comment appelle-t-on un boomerang qui ne revient pas ?|un bout de bois|un traître|un frisbee|un départ définitif
Que dit un œuf à un autre œuf ?|« T’as l’air brouillé »|« Coque-licot ! »|« Tu es poché ? »|« On s’omelette ? »
Pourquoi les canards sont-ils toujours à l’heure ?|ils sont dans l’étang|ils ont une montre|ils se lèvent tôt|ils volent vite|Dans les temps. L’étang. Voilà.
# Expressions de chez nous
Complète : « Il ne faut pas vendre la peau de l’ours avant de… »|l’avoir tué|l’avoir brossée|lui avoir demandé|connaître son prix
« Poser un lapin », c’est…|ne pas venir au rendez-vous|offrir un animal|cuisiner le dimanche|tricher aux cartes
« Avoir un poil dans la main », c’est être…|paresseux|sale|ours|magicien
« Tomber dans les pommes », c’est…|s’évanouir|aimer le cidre|rater une marche|être jardinier
« Peigner la girafe », c’est…|faire un travail inutile|être coiffeur au zoo|mentir|grimper haut
« Avoir le cafard », c’est être…|déprimé|mal logé|affamé|courageux
« Il pleut des cordes » se dit en anglais qu’il pleut…|des chats et des chiens|des grenouilles|des parapluies|des saucisses
« Quand les poules auront des dents » se dit en anglais « quand… voleront »|les cochons|les vaches|les tortues|les pizzas
« Ménager la chèvre et le chou », c’est…|ne fâcher personne|faire une potée|nettoyer la ferme|être végétarien
« Avoir d’autres chats à fouetter », c’est…|avoir plus important à faire|détester les animaux|être pâtissier|être en retard
« Se mettre sur son 31 », c’est…|bien s’habiller|fêter le Nouvel An|conduire vite|avoir de la fièvre
« Mettre les pieds dans le plat », c’est…|faire une gaffe|manger salement|danser à table|prendre un bain
« Coûter les yeux de la tête », c’est coûter…|très cher|des lunettes|une greffe|deux euros
« Être au bout du rouleau », c’est être…|épuisé|aux toilettes|peintre|arrivé|Les trois autres marchent aussi, selon les jours.
« Avoir un chat dans la gorge », c’est être…|enroué|allergique|mal nourri|amoureux
« Tirer les vers du nez », c’est…|faire parler quelqu’un|soigner un rhume|partir à la pêche|écrire un poème
« Avoir la moutarde qui monte au nez », c’est…|s’énerver|trop manger|éternuer|être de Dijon
« Raconter des salades », c’est…|mentir|être maraîcher|faire un régime|lire une recette
« Donner sa langue au chat », c’est…|renoncer à deviner|embrasser un animal|se taire pour toujours|goûter les croquettes
« Avoir du pain sur la planche », c’est avoir…|beaucoup de travail|très faim|une boulangerie|du retard
« Chercher midi à 14 heures », c’est…|compliquer les choses|avoir faim trop tard|casser sa montre|voyager loin
« Avoir les dents longues », c’est être…|ambitieux|un vampire|un morse|bavard
« Pédaler dans la semoule », c’est…|s’embrouiller|faire du sport au Maroc|cuisiner à vélo|gagner facilement
« Avoir une araignée au plafond », c’est être…|un peu fou|mal ménagé|célibataire|bricoleur
« Être une tête de mule », c’est être…|têtu|bête|décoiffé|rapide
« Noyer le poisson », c’est…|embrouiller pour éviter le sujet|rater sa pêche|trop saler|vider l’aquarium
« Sauter du coq à l’âne », c’est…|changer brusquement de sujet|faire de l’équitation|visiter une ferme|se lever tôt
« Avoir le melon », c’est…|se croire supérieur|faire un régime|avoir mal à la tête|porter un chapeau
« Se faire rouler dans la farine », c’est…|se faire arnaquer|devenir beignet|tomber chez le boulanger|être tout pâle
Au Québec, « avoir la guédille au nez », c’est…|avoir le nez qui coule|être en colère|sentir le homard|être distrait
En Belgique, un « GSM », c’est…|un téléphone portable|une friterie|un parapluie|un gros sandwich maison
Au Québec, un « char », c’est…|une voiture|un tank|une chaussure|un caribou
En Suisse, comment dit-on 70 ?|septante|soixante-dix-dix|sept-tante|heptante
# Mots improbables
Qu’est-ce qu’un « nycthémère » ?|un jour et une nuit|une chauve-souris|une insomnie|un fromage grec
Qu’est-ce que la « procrastination » ?|tout remettre à demain|une maladie de peau|l’art du découpage|une religion|La définition complète arrivera demain.
Qu’est-ce qu’un « rastaquouère » ?|un étranger au luxe tapageur|un plat épicé|un coiffeur|un petit tambour
Qu’est-ce qu’une « billevesée » ?|une parole sans valeur|une bille en verre|une robe évasée|un petit pain
Qu’est-ce qu’un « galimatias » ?|un discours confus|un galion|un gâteau aux noix|un matelas
Que fait quelqu’un qui « lantiponne » ?|il perd son temps en bavardages|il jardine|il éternue|il ponce
Qu’est-ce que la « coulrophobie » ?|la peur des clowns|la peur des couleurs|la peur de couler|la peur des courges
Qu’est-ce que la « nomophobie » ?|la peur d’être sans téléphone|la peur des nombres|la peur des noms|la peur des nomades
Un « sybarite », c’est quelqu’un qui…|aime le luxe et les plaisirs|vient de Sibérie|dompte des serpents|prédit l’avenir
Qu’est-ce qu’un « olibrius » ?|un drôle de bonhomme|un os du pied|un empereur gaulois|une huile d’olive
Qu’est-ce que « l’esperluette » ?|le signe &|une petite perle|une danse|une cousine de l’alouette
Comment s’appelle le signe # sur les réseaux ?|le croisillon (hashtag)|la grille-pain|le carré magique|le gaufrier
Qu’est-ce qu’un « gougnafier » ?|un bon à rien|un vendeur de gougères|un ramoneur|un chanteur d’opéra
« Déambuler », c’est…|marcher sans but|conduire une ambulance|perdre son bulbe|tomber de haut
« À tire-larigot » veut dire…|en grande quantité|en courant|à moitié prix|en cachette
Une « ripopée », c’est…|un mélange de mauvais vins|une chute|une danse du Sud|une poupée ratée
Que veut dire « callipyge » ?|qui a de belles fesses|qui écrit bien|qui a des cals|qui aime les pigeons|Il y a même une statue de Vénus à ce nom.
Un « pandiculateur » serait quelqu’un qui…|s’étire en bâillant|élève des pandas|calcule les pandémies|fait des pendentifs
Qu’est-ce que la « pogonophobie » ?|la peur des barbes|la peur des ponts|la peur du pogo|la peur des pigeons
« Vermillon » est une nuance de…|rouge|vert|jaune|bleu
Qu’est-ce qu’un « malotru » ?|une personne grossière|un plat raté|un arbre tordu|une mauvaise truite
Un « zinzolin », c’est…|un violet rougeâtre|un petit fou|un insecte bruyant|un instrument à vent
# À table !
Avec quoi fait-on traditionnellement la mousse au chocolat ?|des œufs|du savon|de la levure|du yaourt grec
La tomate, botaniquement, c’est…|un fruit|un légume|une racine|une fleur|Mais ne la mets pas dans la salade de fruits.
Botaniquement, laquelle est une vraie baie ?|la banane|la fraise|la framboise|la mûre|La nature a clairement improvisé.
D’où vient le croissant à l’origine ?|d’Autriche|de Paris|de Turquie|de Belgique
De quel pays vient la pizza hawaïenne ?|du Canada|d’Hawaï|d’Italie|du Mexique|Inventée en Ontario. L’Italie n’a toujours pas pardonné.
Quel aliment peut se conserver des milliers d’années ?|le miel|le camembert|le jambon|la banane
Qu’est-ce que la « cancoillotte » ?|un fromage coulant|une danse|un oiseau|une insulte jurassienne
Le « surströmming » suédois est un hareng…|fermenté qui sent très fort|au chocolat|en gelée de fraise|séché au soleil|Il s’ouvre dehors. Loin. Chez les voisins.
Qu’est-ce que le « haggis » écossais ?|une panse de brebis farcie|un gâteau au beurre|un saumon fumé|un oiseau rare
Quelle épice est la plus chère au monde ?|le safran|la vanille|le poivre|la cannelle
Que mange-t-on dans des « tripes à la mode de Caen » ?|de l’estomac de bœuf|du poisson|des pommes|des pâtes
De quoi est fait le tofu ?|de soja|de riz|de lait|de tristesse
Le wasabi est de la même famille que…|la moutarde|le piment|le concombre|l’avocat
De quelle ville viennent les bêtises, célèbres bonbons ?|Cambrai|Lille|Toulouse|chez toi
Dans le nord de la France, un « welsh », c’est surtout…|du cheddar fondu|une bière sans alcool|un ragoût de lapin|une tarte au sucre
Quel sandwich porte le nom d’un comte joueur de cartes ?|le sandwich lui-même|le panini|le burger|le kebab|Le comte de Sandwich ne voulait pas quitter la table de jeu.
Quelle est la couleur d’origine de beaucoup de carottes avant l’orange ?|violette|bleue|rose|transparente
Que signifie « al dente » ?|à la dent|au dentiste|à demain|aux dés
Combien de temps met en gros un œuf dur ?|10 minutes|3 minutes|30 minutes|1 heure
Que met-on dans une vraie carbonara romaine ?|du guanciale|de la crème|des champignons|du ketchup|Ajoute de la crème et un Italien pleure quelque part.
Quel fruit cru empêche la gélatine de prendre ?|l’ananas|la fraise|la cerise|la pomme|Ses enzymes digèrent la gélatine. Et un peu ta langue.
Le « chocolat blanc » ne contient pas de…|pâte de cacao|sucre|beurre de cacao|lait
De quelle plante vient la vanille ?|une orchidée|un cactus|un palmier|un rosier
Pain au chocolat ou chocolatine : où dit-on surtout chocolatine ?|dans le Sud-Ouest|en Alsace|à Lille|en Corse|Le débat a déjà brisé des familles.
Dans Ratatouille, quel plat Rémy sert-il au terrible critique ?|une ratatouille|un gratin|une omelette|un croque-monsieur|Le titre donnait un léger indice.
Qu’est-ce que le « casu marzu » sarde ?|un fromage à asticots|un vin pétillant|un pain noir|un jambon fumé|Ceux qui sautent sont en option.
# Cinéma et séries
Dans Titanic, qui se prend pour « le maître du monde » à l’avant du bateau ?|Jack|Rose|le capitaine|l’iceberg
Quel est le prénom du Terminator joué par Schwarzenegger ?|il n’en a pas, c’est un T-800|Arnold|Kevin|John
Dans Shrek, quel légume l’ogre compare-t-il aux ogres ?|l’oignon|le poireau|le chou|la betterave|Parce que ça a des couches.
Comment s’appelle le poisson que cherche Marin ?|Nemo|Dory|Willy|Bubulle
Quel super-héros est un milliardaire déguisé en chauve-souris ?|Batman|Superman|Spider-Man|Robin
Dans Star Wars, qui est le père de Luke ?|Dark Vador|Obi-Wan|Yoda|Chewbacca|Désolé pour le divulgâchage. Il date de 1980.
Quelle phrase dit E.T. ?|« Téléphone maison »|« Je reviendrai »|« Appelle-moi un taxi »|« Pas de réseau »
Dans Les Visiteurs, comment s’appelle l’écuyer de Godefroy ?|Jacquouille|Jacquard|Jackie|Perceval
Dans Le Dîner de cons, avec quoi François Pignon fait-il ses maquettes ?|des allumettes|des Lego|des cure-dents|des spaghettis
Dans Astérix et Obélix : Mission Cléopâtre, quel est le métier de Numérobis ?|architecte|druide|cuisinier|livreur
Dans Kaamelott, que répète Perceval ?|« C’est pas faux »|« C’est pas moi »|« C’est l’heure »|« À table »
De quelle couleur sont les Schtroumpfs ?|bleus|verts|jaunes|violets
Combien de nains vivent avec Blanche-Neige ?|7|6|8|101
Quel est le métier de Bob l’éponge ?|cuisinier|pompier|dentiste|plongeur
Que mange Popeye pour devenir fort ?|des épinards|des haricots|du poulet|des protéines en poudre
Dans Harry Potter, que faut-il traverser pour rejoindre le quai 9 ¾ ?|un mur|une porte tournante|un miroir|un contrôle des billets
Quel animal est Scooby-Doo ?|un dogue allemand|un labrador|un loup|un poney
Dans Friends, dans quel café se retrouvent-ils ?|Central Perk|Starbucks|MacLaren’s|le Café de la Gare
Dans La Reine des neiges, qu’adore Olaf le bonhomme de neige ?|l’été|l’hiver|les chiens|les sèche-cheveux
Dans Matrix, quelle pilule Neo prend-il ?|la rouge|la bleue|la verte|du paracétamol
Quel film met en scène un requin et une musique à deux notes ?|Les Dents de la mer|Titanic|Le Grand Bleu|Abyss
Dans Retour vers le futur, quelle voiture voyage dans le temps ?|une DeLorean|une Twingo|une Ferrari|une 2 CV
Comment s’appelle le bébé star de The Mandalorian ?|Grogu|Bébé Vador|Yodinou|Gizmo
Dans Le Roi Lion, que signifie « Hakuna matata » ?|pas de soucis|à table|cours plus vite|bonjour le lion
Dans Intouchables, quel est le métier de Driss ?|aide à domicile|chauffeur de bus|danseur|parapentiste
De quelle planète vient Superman ?|Krypton|Mars|Saturne|Namek
Dans Jurassic Park, d’où vient l’ADN des dinosaures ?|d’un moustique dans l’ambre|d’un os de frigo|d’un œuf surgelé|d’internet
Quel train emmène les élèves à Poudlard ?|le Poudlard Express|le TER Bretagne|l’Orient-Express|le Magicobus
Dans OSS 117 : Le Caire, nid d’espions, qui joue Hubert ?|Jean Dujardin|Gad Elmaleh|Dany Boon|Alain Chabat
Dans Bienvenue chez les Ch’tis, quel est le métier du héros ?|directeur de la Poste|boulanger|policier|professeur
# Films en émojis
🦁👑|Le Roi Lion|Madagascar|Narnia|Zootopie
🚢🧊💔|Titanic|La Croisière s’amuse|L’Âge de glace|Moby Dick
🐀👨‍🍳🥘|Ratatouille|Stuart Little|Top Chef|Souris City
🕷️👨|Spider-Man|Arachnophobie|Ant-Man|Mille-pattes
👻🚫|SOS Fantômes|Casper|Scream|Ghost
🦖🏞️|Jurassic Park|Godzilla|Le Petit Dinosaure|King Kong
🐠🔍👨|Le Monde de Nemo|Aquaman|Les Dents de la mer|La Petite Sirène
🧙‍♂️💍🌋|Le Seigneur des anneaux|Harry Potter|Merlin|Pompéi
👸🍎😴|Blanche-Neige|Cendrillon|Raiponce|Mulan
🤡🎈|Ça|Joker|Dumbo|Là-haut
🏠🎈👴|Là-haut|Ça|Maman, j’ai raté l’avion|Le Magicien d’Oz
👦🏠✈️😱|Maman, j’ai raté l’avion|Terminal|Peter Pan|Shining
🐼🥋|Kung Fu Panda|Karaté Kid|Mulan|Madagascar
❄️👸⛄|La Reine des neiges|L’Âge de glace|Narnia|Le Père Noël est une ordure
🧞‍♂️🪔🐒|Aladdin|Tarzan|Le Livre de la jungle|Indiana Jones
🦈🏖️|Les Dents de la mer|Free Willy|Baywatch|Camping
🤖❤️🌱|WALL-E|Terminator|Transformers|I, Robot
👩‍🦰🏹🐻|Rebelle|Hunger Games|Robin des Bois|Paddington
🥊🇺🇸🏃|Rocky|Forrest Gump|Karaté Kid|Taxi
🏃‍♂️🍫🪑|Forrest Gump|Charlie et la chocolaterie|Rocky|Fast and Furious
🏴‍☠️🌊💀|Pirates des Caraïbes|Titanic|Peter Pan|Waterworld
🐉🥚👑⚔️|Game of Thrones|Shrek|Eragon|Vikings
💊🕶️🐇|Matrix|Alice au pays des merveilles|Men in Black|Dr House
👽🚲🌕|E.T.|Alien|Tour de France|Apollo 13
🐝🎬|Bee Movie|Maya la reine|Fourmiz|1001 pattes
🧸🚀🤠|Toy Story|Ted|Apollo 13|Lucky Luke
# Jeux vidéo et internet
Quel est le métier d’origine de Mario ?|plombier|pompier|pizzaïolo|influenceur|Dans Donkey Kong, il était même charpentier.
Comment s’appelle le frère de Mario ?|Luigi|Wario|Bowser|Super Kevin
Dans Minecraft, quel monstre vert explose ?|le Creeper|le Zombie|le Slime|le Légume
Dans Zelda, comment s’appelle le héros ?|Link|Zelda|Ganon|Hyrule|Non, Zelda, c’est la princesse. Depuis 1986.
Quelle est la couleur de Sonic ?|bleu|rouge|vert|jaune
Que collectionne Sonic ?|des anneaux|des pièces|des bananes|des contraventions
Quel Pokémon est jaune et lance des éclairs ?|Pikachu|Psykokwak|Miaouss|Abra
En quoi évolue Magicarpe, le Pokémon inutile ?|Léviator|Sushi|Tortank|Superkarpe
Combien de temps vit en gros la batterie d’un Nokia 3310 dans la légende ?|éternellement|2 heures|un quart d’heure|jusqu’au dîner
Que signifie « LOL » ?|laughing out loud|lots of llamas|love on line|livre ouvert lentement
Que signifie « AFK » ?|loin du clavier|à fond Kevin|ami fan de karaté|arrête, fais-le
Dans Tetris, combien de carrés composent chaque pièce ?|4|3|5|6
De quoi se nourrit Pac-Man ?|de pac-gommes|de champignons|de pièces|de pixels morts
Quel mot de passe arrive très souvent en tête des plus utilisés ?|123456|motdepasse!|azerty99|jetaime|Si c’est le tien, change-le. Maintenant.
Que veut dire « Wi-Fi » exactement ?|rien de précis|Wireless Fidelity Foundation|Wire Fixed|With Fiber|C’est un nom de marque inventé pour sonner comme « hi-fi ».
Quelle erreur affiche une page introuvable ?|404|200|007|911
Quel moteur de recherche doit son nom à un nombre énorme ?|Google|Yahoo|Bing|Qwant|Le gogol : un 1 suivi de cent zéros.
Que représente l’icône « enregistrer » d’origine ?|une disquette|une machine à laver|un frigo|une télé|Les plus jeunes y voient un distributeur de boissons.
Dans Among Us, que doit faire l’imposteur ?|éliminer l’équipage|réparer le vaisseau|faire la cuisine|payer le loyer
Dans Les Sims, comment piégeait-on un Sim dans la piscine ?|en retirant l’échelle|en vidant l’eau|en ajoutant un requin|en coupant le son|On l’a tous fait. On n’en parle pas.
Quel studio français a créé les Lapins Crétins ?|Ubisoft|Nintendo|Rockstar|Ankama
Dans GTA, que veut dire le sigle ?|vol de voiture|grande tarte aux abricots|garage tout automatique|guerre totale avancée|Grand theft auto.
Dans Mario Kart, qui vise la carapace bleue ?|le premier|le dernier|le deuxième|le public|Et pourtant, on dirait toujours toi.
Quelle est la première vidéo publiée sur YouTube ?|un homme au zoo|un chat au piano|une publicité|un gâteau raté|« Me at the zoo », 19 secondes, en 2005.
Que signifie « GG » en fin de partie ?|good game|gros gâteau|gagné, gros|grand-guignol
Quelle touche sert surtout à « rafraîchir » une page sous Windows ?|F5|F1|Échap|Pause café
Quel objet Steve de Minecraft fabrique-t-il en premier, en général ?|un établi|un lit à eau|une épée laser|un canapé
# Le corps, cette machine
Quelle partie du corps continue de grandir un peu toute la vie ?|les oreilles|les yeux|les dents|les genoux|C’est surtout le cartilage qui s’étire. Merci la gravité.
Combien d’os a un adulte ?|206|106|306|412
Quel est le plus grand organe du corps ?|la peau|le foie|le poumon|l’estomac
Comment s’appelle le bruit du ventre qui gargouille ?|un borborygme|un gloussement|un ventriloque|un tambourin
Quel nom savant porte le hoquet ?|la myoclonie phrénoglottique|le hoquetum maximum|la hoquetose|la spasmophilie du goûter
À quoi sert la morve ?|à piéger les poussières|à rien|à coller les enveloppes|à respirer sous l’eau
Où se trouve le plus petit os du corps ?|dans l’oreille|dans le petit doigt|dans le nez|dans l’orteil
Combien de litres de salive produit-on par jour, à peu près ?|environ 1|environ 10|un dé à coudre|5 seaux
Que se passe-t-il quand on éternue ?|on ferme les yeux par réflexe|le cœur explose|on oublie son prénom|on rétrécit
Pourquoi a-t-on la chair de poule ?|de petits muscles dressent les poils|on couve un œuf|la peau rétrécit|le sang gèle
Quel muscle travaille sans jamais se reposer ?|le cœur|le biceps|le mollet|la langue de ton voisin
Quel sens est directement lié aux souvenirs et passe par le nez ?|l’odorat|l’ouïe|le toucher|le bon sens
Pourquoi les doigts se fripent-ils dans le bain ?|le système nerveux le commande|l’eau les vieillit|ils rétrécissent|ils boivent|Ça aiderait à mieux tenir les objets mouillés.
Les bébés naissent avec combien d’os par rapport aux adultes ?|plus|moins|autant|aucun, ils sont mous|Près de 300, qui se soudent en grandissant.
Quelle est la température normale du corps ?|environ 37 °C|environ 25 °C|environ 42 °C|180 °C, chaleur tournante
Quel doigt porte aussi le nom d’auriculaire ?|le petit doigt|le pouce|l’index|le majeur|Parfait pour l’oreille, d’où son nom.
Combien de papilles gustatives a-t-on, environ ?|des milliers|une douzaine|deux|une par repas
Un groupe sanguin est dit « donneur universel ». Lequel ?|O négatif|AB positif|A positif|B négatif
Quand on se cogne le coude et que ça électrise tout le bras, qu’a-t-on touché ?|un nerf|un os cassé|une veine|une prise de courant
# Histoire pas banale
Contre quels oiseaux l’Australie a-t-elle « fait la guerre » en 1932 ?|les émeus|les pigeons|les perroquets|les mouettes|Les émeus ont gagné.
Quel empereur romain aurait voulu nommer son cheval consul ?|Caligula|Néron|Auguste|Hadrien
À Strasbourg, en 1518, quelle étrange épidémie a frappé la ville ?|une envie irrésistible de danser|un fou rire|une perte de cheveux|le hoquet|Des jours entiers. Sans DJ.
Avec quoi les Romains lavaient-ils leur linge ?|de l’urine|du vin|du lait|du parfum|L’ammoniaque nettoie bien. Bon appétit.
Quel animal les Égyptiens vénéraient-ils particulièrement ?|le chat|le hamster|la vache violette|le caniche|Les chats ne l’ont jamais oublié.
Quel tableau Napoléon aurait-il eu dans sa chambre ?|La Joconde|Guernica|Le Cri|Les Tournesols
Quel était le vrai problème des dents de bois de George Washington ?|elles n’étaient pas en bois|elles brûlaient|les termites|elles flottaient|C’était de l’ivoire, du métal et des dents véritables.
Qui a surtout conçu la guillotine ?|le chirurgien Antoine Louis|le docteur Guillotin|Robespierre|un vendeur de saucisson|Guillotin l’a seulement proposée, et il a détesté qu’on lui donne son nom.
Combien de temps a duré la guerre de Cent Ans ?|116 ans|100 ans|99 ans|un week-end
Quelle fut la guerre la plus courte de l’histoire ?|environ 40 minutes|3 jours|une semaine|un mois|Royaume-Uni contre Zanzibar, en 1896.
Quel savant se serait écrié « Eurêka ! » dans son bain ?|Archimède|Pythagore|Newton|Pasteur
Quel fruit serait tombé près de Newton ?|une pomme|une pastèque|une noix de coco|une banane|Avec la noix de coco, on n’aurait pas eu la suite.
À sa construction, que disaient beaucoup d’artistes de la tour Eiffel ?|qu’elle était affreuse|qu’elle était trop petite|qu’il fallait la peindre en rose|qu’elle penchait|Elle devait être démontée au bout de 20 ans.
Que faisait Vercingétorix à Alésia ?|il s’est rendu à César|il a ouvert une auberge|il a gagné|il était en vacances
Qui se serait fait livrer à César, cachée dans un paquet de linge ?|Cléopâtre|Néfertiti|Agrippine|la reine d’Angleterre|La livraison à domicile, version antique.
Quel roi de France est mort après s’être cogné la tête à une porte ?|Charles VIII|Louis XIV|Henri IV|Clovis|À Amboise, en 1498. Baisse la tête.
Quel sport a été joué sur la Lune en 1971 ?|le golf|le tennis|le ping-pong|la pétanque
Quel animal fut envoyé par la France dans l’espace en 1963 ?|une chatte|un coq|une grenouille|un caniche|Elle s’appelait Félicette, et elle est revenue.
Qui a sacré Charlemagne empereur en l’an 800 ?|le pape|sa mère|lui-même|France Gall
Quelle boisson était à l’origine vendue comme remède ?|le Coca-Cola|le lait|l’eau du robinet|le café au lait
# Lieux et records
Quel pays compte le plus de fuseaux horaires, outre-mer compris ?|la France|la Russie|les États-Unis|la Chine|12, grâce à l’outre-mer. Cocorico.
Quel pays du monde a un drapeau qui n’est pas rectangulaire ?|le Népal|le Bhoutan|la Suisse|le Japon
Dans quel village français peut-on habiter en répondant « à Y » ?|Y, dans la Somme|Z, en Alsace|X, à Paris|W, en Corse|Ses habitants s’appellent les Ypsiloniens.
Quelle ville est à cheval sur deux continents ?|Istanbul|Le Caire|Moscou|Athènes
Quel est le pays le plus peuplé du monde aujourd’hui ?|l’Inde|la Chine|les États-Unis|l’Indonésie
Que peut-on faire sur la mer Morte ?|flotter en lisant un journal|surfer|pêcher la sardine|patiner
Quelle ville porte le plus long nom courant, « Krung Thep… » ?|Bangkok|Mumbai|Pékin|Manille
Quel pays a des kangourous sur ses armoiries ?|l’Australie|l’Autriche|la Nouvelle-Zélande|le Canada|En Autriche, on vend des t-shirts « No kangaroos ».
Où se trouve le désert le plus grand du monde, froids compris ?|en Antarctique|en Afrique|en Asie|dans ton frigo
Quel pays possède plus de moutons que d’habitants ?|la Nouvelle-Zélande|la France|le Japon|l’Allemagne
Quel est le plus haut bâtiment du monde ?|le Burj Khalifa|la tour Eiffel|l’Empire State Building|la tour de Pise
Vers quoi penche la tour de Pise ?|le sud|le nord|le vin|le sol lunaire
La Grande Muraille de Chine se voit-elle à l’œil nu depuis la Lune ?|non|oui|seulement le soir|avec un ticket
Quel département français porte le numéro 29 ?|le Finistère|le Finlande|le Morbihan|la Manche
De quelle ville viennent les Bisontins ?|Besançon|Bizerte|Biscarrosse|Buffalo
Comment s’appellent les habitants de Saint-Étienne ?|les Stéphanois|les Saint-Étiennois|les Étienniens|les Verts
Comment s’appellent les habitants de Pont-à-Mousson ?|les Mussipontains|les Mousseux|les Pontamoussons|les Moussaillons
Quel pays n’a ni rivière permanente ni lac naturel ?|l’Arabie saoudite|la Suisse|le Brésil|l’Inde
Où se trouve Montcuq ?|dans le Lot|dans le dos|en Bretagne|à Monaco|Si tu as rigolé, tu as moins de 12 ans. Ou plus.
Quelle capitale est la plus haute parmi celles-ci ?|Quito|Paris|Londres|Berlin
Quel record détient Usain Bolt au 100 mètres ?|9,58 s|10,58 s|8,95 s|7 s, vent dans le dos
Combien de temps faut-il à la lumière du Soleil pour nous atteindre ?|environ 8 minutes|1 seconde|une journée|un an
Sur quelle planète un jour dure-t-il plus longtemps qu’une année ?|Vénus|Mars|Jupiter|la planète Lundi
Quelle ville est surnommée « la Grosse Pomme » ?|New York|Miami|Los Angeles|Rouen
# Musique !
Complète Claude François : « Alexandrie, … »|Alexandra|à demain|Cassandra|à la plage
Complète Joe Dassin : « Aux… »|Champs-Élysées|champs de blé|chants d’été|Galeries Lafayette
Qui chantait « Allumer le feu » ?|Johnny Hallyday|un pompier|Patrick Bruel|Eddy Mitchell
Complète : « Au clair de la lune, mon ami… »|Pierrot|Pedro|Jeannot|Google
Complète Patrick Sébastien : « Ah, si tu pouvais fermer… »|ta gueule|la porte|le frigo|le ban
Qui chante « Papaoutai » ?|Stromae|Soprano|Maître Gims|Orelsan
Combien de musiciens dans un quatuor ?|4|3|5|40
Quel groupe a chanté « Bohemian Rhapsody » ?|Queen|ABBA|les Beatles|U2
Complète ABBA : « Gimme! Gimme! Gimme! (A Man After…) »|Midnight|Breakfast|Monday|All
De quel pays vient ABBA ?|la Suède|la Norvège|l’Allemagne|le rayon meubles
Quel compositeur est devenu sourd ?|Beethoven|Mozart|Vivaldi|Ravel
Complète « La Macarena » : « Dale a tu cuerpo… »|alegría|paella|tranquilo|vacaciones
Quelle danse a rendu PSY célèbre ?|le Gangnam Style|la Lambada|le Moonwalk|la bourrée
Qui faisait le « moonwalk » ?|Michael Jackson|Neil Armstrong|Elvis Presley|Prince
Dans « Une souris verte », que fait-on de la souris ?|on l’attrape par la queue|on la lave|on l’épouse|on la branche en USB
Que doit sonner Frère Jacques ?|les matines|la fin de la récré|chez les voisins|l’alarme incendie|Il dort encore, le bougre.
Dans « Il était un petit navire », qu’avait-il de spécial ?|il n’avait jamais navigué|il coulait tout le temps|il était en papier|il avait un toboggan
Quel instrument a des tuyaux, un sac et des voisins fâchés ?|la cornemuse|le trombone|l’aspirateur|la harpe
Combien de cordes a une guitare classique ?|6|4|8|12
Qui a chanté « Alors on danse » ?|Stromae|Daft Punk|David Guetta|Angèle
Quel duo français jouait avec des casques de robots ?|Daft Punk|Air|Justice|les Frères Jacques
Complète Céline Dion : « Pour que tu m’aimes… »|encore|un peu|mardi|au Canada
Quel groupe a chanté « Les Démons de minuit » ?|Images|Téléphone|Indochine|Début de soirée|Et « Nuit de folie », c’est Début de soirée. Ne confonds jamais ça à un mariage.
Que fait-on « à la queue leu leu » ?|on se suit|on mange une glace|on dort|on fait la vaisselle
# Situations absurdes
Un canard entre dans une banque. Que demande-t-il ?|de la liquidité pour sa mare|un code secret|un distributeur de pain|un chèque en bois
Tu croises un ours. Quelle est la pire idée ?|lui proposer un selfie|reculer doucement|parler calmement|garder ses distances
Que faire si ton grille-pain te parle ?|dormir un peu plus|négocier|l’épouser|lui répondre en miettes
Quel métier est le plus dangereux pour un ballon de baudruche ?|acupuncteur|bibliothécaire|facteur|jardinier zen
Quel objet est le plus lourd à minuit devant le frigo ?|ta conscience|le fromage|la porte|le yaourt
Combien de chaussettes ressortent d’une machine où tu en as mis dix ?|9|10|12|11|C’est une loi de la physique.
Quand arrive toujours le livreur ?|quand tu es sous la douche|à l’heure prévue|avant la commande|en parachute
De quel côté tombe la tartine ?|côté confiture|côté pain|sur la tranche|elle vole|Une vraie étude l’a montré : à hauteur de table, elle n’a le temps que d’un demi-tour.
Quelle est la bonne tenue pour un entretien d’embauche ?|une chemise propre|un costume de homard|une serviette de bain|une cape d’invisibilité
Combien de temps dure « j’arrive dans 5 minutes » ?|au moins 25 minutes|5 minutes|4 minutes|ça n’a jamais fini
Que dit toujours quelqu’un qui perd à un jeu ?|« Ma manette bugue »|« Bien joué, tu es meilleur »|« Je l’ai mérité »|« Merci pour la leçon »
Pourquoi ton chat pousse-t-il ton verre ?|parce qu’il existe|pour nettoyer|par accident|pour vérifier la gravité terrestre
Que contient vraiment le tiroir de la cuisine que personne n’ouvre ?|des piles, un briquet et le mystère|des couverts|de l’argent|rien
Quel est le superpouvoir officiel des mamans ?|trouver ce que tu as « cherché partout »|voler|l’invisibilité|cracher du feu
Combien de fois vérifie-t-on que la porte est fermée ?|une fois de trop|jamais|tous les ans|une par serrurier
Quelle est la durée d’un « dernier épisode et je dors » ?|une saison|20 minutes|un générique|2 minutes
Que fait l’oncle au mariage à 2 heures du matin ?|la chenille|ses comptes|du yoga|une sieste raisonnable
Quel est l’ennemi naturel du petit orteil ?|le coin du meuble|le gros orteil|le moustique|la moquette
Qui a mangé le dernier biscuit ?|personne n’a rien vu|le chien, qui est au régime|un fantôme gourmand|le biscuit lui-même
Que se passe-t-il quand on dit « il ne se passe rien ce soir » ?|il se passe quelque chose|rien|il neige|un ange passe en trottinette
Quel est le nom du voisin qui perce le dimanche à 8 heures ?|on ne peut pas l’écrire ici|Monsieur Silence|Bob|Perceval
Pour impressionner un pigeon, il faut…|une miette|un diplôme|une belle voiture|parler couramment roucoulais
Que répond un ado à « Tu as rangé ta chambre ? »|« Ouais, presque »|« Oui, et aussi le salon »|« Je l’ai repeinte »|« Avec plaisir, mère »
Quelle est la file la plus lente du supermarché ?|la tienne|celle de gauche|celle de droite|la caisse rapide
# Trouve le mensonge
Lequel est FAUX ?|les autruches mettent la tête dans le sable|les vaches ont des meilleures amies|les escargots ont des dents|les chèvres ont les pupilles rectangulaires
Lequel est FAUX ?|on n’utilise que 10 % de son cerveau|le cerveau est surtout fait d’eau|le cerveau ne sent pas la douleur|le cerveau consomme beaucoup d’énergie
Lequel est FAUX ?|les chauves-souris sont aveugles|les chauves-souris sont des mammifères|certaines boivent du sang|elles dorment tête en bas
Lequel est FAUX ?|les poissons rouges oublient tout en 3 secondes|les requins existaient avant les arbres|les méduses n’ont pas de cerveau|certains poissons volent hors de l’eau
Lequel est FAUX ?|le taureau est énervé par le rouge|le taureau distingue mal le rouge|c’est le mouvement qui l’attire|la vache est la femelle du taureau
Lequel est FAUX ?|les Vikings portaient des casques à cornes|les Vikings avaient des peignes|les Vikings sont allés en Amérique|les Vikings faisaient du commerce
Lequel est FAUX ?|la foudre ne tombe jamais deux fois au même endroit|la foudre est plus chaude que la surface du Soleil|la tour Eiffel est souvent foudroyée|on voit l’éclair avant d’entendre le tonnerre
Lequel est FAUX ?|un chewing-gum avalé reste 7 ans dans le ventre|un chewing-gum avalé finit par ressortir|on mâchait déjà de la résine à la préhistoire|les Grecs mâchaient du mastic
Lequel est FAUX ?|se raser fait repousser les poils plus épais|les cheveux poussent d’environ 1 cm par mois|les ongles des mains poussent plus vite que ceux des pieds|on perd des cheveux tous les jours
Lequel est FAUX ?|l’Everest est le sommet le plus éloigné du centre de la Terre|le mont Blanc grandit et rapetisse avec la neige|l’Everest grandit encore un peu|il y a des volcans sous la mer|C’est le Chimborazo, en Équateur, grâce au renflement de la Terre.
Lequel est FAUX ?|Einstein était nul en maths|Einstein jouait du violon|on lui a proposé d’être président d’Israël|son cerveau a été volé après sa mort
Lequel est FAUX ?|les caméléons changent surtout de couleur pour se cacher|leurs yeux bougent séparément|leur langue est très longue|leur couleur dépend de leur humeur
Lequel est FAUX ?|le Soleil brûle comme un feu de camp|le Soleil est une étoile|le Soleil tourne sur lui-même|le Soleil contient presque toute la masse du système solaire|Pas de flammes : c’est de la fusion nucléaire. N’y grille pas de guimauves.
Lequel est FAUX ?|Napoléon était minuscule|Napoléon est né en Corse|Napoléon est mort à Sainte-Hélène|Napoléon a créé la Légion d’honneur|Environ 1,69 m : dans la moyenne de l’époque.
Lequel est FAUX ?|les carottes donnent une vue de super-héros|les carottes contiennent du bêta-carotène|en manger trop peut rendre la peau orange|la carotte est une racine|Une rumeur lancée par les Britanniques pendant la guerre pour cacher leurs radars.
Lequel est FAUX ?|le sucre rend les enfants hyperactifs|le sucre abîme les dents|le miel contient du sucre|le ketchup contient du sucre|Les études n’ont rien trouvé. Désolé, les parents.
Lequel est FAUX ?|les fourmis dorment dans des lits|les fourmis élèvent des pucerons|les fourmis portent plus que leur poids|certaines fourmis cultivent des champignons
Lequel est FAUX ?|la Joconde a de grands sourcils|la Joconde a été volée en 1911|la Joconde est peinte sur du bois|la Joconde est plus petite qu’on croit
Lequel est FAUX ?|le cochon transpire beaucoup|le cochon est intelligent|le cochon peut attraper des coups de soleil|le cochon sait nager
Lequel est FAUX ?|Frankenstein est le nom du monstre|Frankenstein est le nom du savant|le roman a été écrit par une femme|elle avait environ 18 ans en le commençant
# Langues étrangères
En allemand, « Handschuh », le gant, veut dire mot à mot…|chaussure de main|main qui chauffe|sac à doigts|poignée de porte
En allemand, « Schildkröte », la tortue, veut dire mot à mot…|crapaud à bouclier|lézard lent|soupe à pattes|caillou vivant
En anglais, « butterfly » veut dire papillon, mais mot à mot…|mouche à beurre|fleur volante|aile de nuit|beurre volé
Que veut dire « embarazada » en espagnol ?|enceinte|embarrassée|embrassée|en bazar|Le piège qui a gâché des vacances.
En anglais, que veut dire « preservative » ?|un conservateur alimentaire|un préservatif|un gardien|une réserve naturelle|Ne demande jamais s’il y en a dans la confiture… en français.
Que veut dire « burro » en italien ?|beurre|âne|bureau|bourreau|Et en espagnol, c’est l’âne. Bon courage pour les tartines.
Que veut dire « arigato » ?|merci|gâteau au riz|au revoir|je suis perdu
Comment dit-on « santé ! » en allemand ?|Prost !|Gesund !|Wurst !|Schnell !
Que veut dire « sayonara » ?|au revoir|bonsoir|bon appétit|sans gluten
En anglais, « a French kiss » est un baiser…|avec la langue|sur la main|à l’ail|sur les deux joues
En anglais, « to take French leave », c’est…|filer en douce|faire grève|partir en Provence|arriver en retard|En français, on dit « filer à l’anglaise ». Match nul.
Que veut dire « gracias » ?|merci|gras|s’il vous plaît|grand-mère
Que veut dire « pommes de terre » en québécois familier ?|patates|terriennes|poutines crues|cailloux à frites
Comment dit-on « ananas » en anglais ?|pineapple|ananas|bananas|anana’s
Quel cri fait le coq en anglais ?|cock-a-doodle-doo|cocorico|kikeriki|good morning
Et en allemand, que dit le coq ?|kikeriki|cocorico|achtung|cock-a-doodle-doo
Que veut dire « spasiba » en russe ?|merci|spaghetti|pas si bas|bonjour
Que veut dire « ciao » ?|salut|jamais|chaud|chat
En espagnol, « constipado » veut dire qu’on est…|enrhumé|constipé|content|en retard|À savoir avant d’aller à la pharmacie.
Que veut dire « krankenwagen » en allemand ?|ambulance|camion-grue|crâne de voiture|char d’assaut|Tout sonne plus grave en allemand.
Quel mot danois décrit un bonheur bien au chaud ?|hygge|hugo|ikea|plaid`;
  const GM = (window.GM = window.GM || {}); let s = '';
  /** [style, question, bonne réponse, trois mauvaises, remarque] */
  GM.QUIZ = []; for (const l of T.split('\n')) if (l[0] === '#') s = l.slice(2); else GM.QUIZ.push([s, ...l.split('|')]);
})();
