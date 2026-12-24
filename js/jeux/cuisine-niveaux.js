/* Cuisine en Folie : les dix salles, de la plus simple à la plus folle. Une salle = 13 × 8 cases.
   Meubles : t tomate, s salade, p pain, v steak haché, f fromage, a assiettes ; D découpe, F feu, C comptoir, L service, X poubelle ; 1 2 3 4 tapis qui emporte les aliments (haut, droite, bas, gauche).
   Sols : . carrelage, : rue, * glace, ~ eau, = et # ponts qui s'ouvrent à tour de rôle, ↑ → ↓ ← trottoir roulant ; o : porte, ouverte seulement s'il n'y a personne de l'autre côté. */
(function () {
  'use strict';
  const { GM } = window;
  // plats : numéros dans PLATS (js/jeux/cuisine.js) ; gens : files de passants (colonne x ou ligne y, sens) ; rythme et patience : multiplicateurs ; pal : deux sols, meuble, dessus, fond
  GM.CUISINES = [
    { nom: 'La cantine', twist: 'Rien de spécial. Profitez-en pour vous répartir les tâches.', plats: [0, 1, 2], rythme: 1.1, patience: 1.15, pal: ['#fdf0d5', '#f4e1bd', '#b08968', '#ddb892', '#8ecae6'],
      plan: ['CCtCsCCpCvCCC', 'D...........C', 'D...........F', 'C..CCCCCCC..F', 'a..CCCCCCC..F', 'C...........C', 'X...........C', 'CCCDCCLLCCCCC'] },
    { nom: 'Le grand tour', twist: 'Un seul couloir, étroit, qui fait le tour de la cuisine.', plats: [0, 1, 2], rythme: 1.05, patience: 1.1, pal: ['#e3f2e1', '#cfe6cc', '#6a8f73', '#a9c9ab', '#4f8f7a'],
      plan: ['CCtCsCCpCCvCC', 'D...........F', 'D.CCCCCCCCC.F', 'C.CCCCCCCCC.C', 'a.CCCCCCCCC.C', 'C.CCCCCCCCC.C', 'C...........C', 'CCCXCLLCCCaCC'] },
    { nom: 'La rue passante', twist: 'Une rue traverse la cuisine. Les passants ne s’arrêtent pas : ils te poussent.', plats: [0, 1, 2, 3], rythme: 1, patience: 1.05, gens: [{ x: 6.5, s: 1 }, { x: 7.5, s: -1 }], pal: ['#fbe3d0', '#f3d2b8', '#a5674a', '#d99a77', '#7a8794'],
      plan: ['CtCsCC::CCCDC', 'a.....::....D', 'C.....::....C', 'C.....::....F', 'p.....::....F', 'C.....::....v', 'X.....::....C', 'CCCCDC::LLCCC'] },
    { nom: 'Les deux rives', twist: 'Un canal et deux petits ponts. Si tu tombes à l’eau, tu perds ce que tu portes.', plats: [1, 2, 3, 4], rythme: 1, patience: 1, pal: ['#f6efe0', '#e8dcc3', '#8a6f4e', '#c9a877', '#5aa9c4'],
      plan: ['CtCsC~~~CDDCC', 'C....~~~....C', 'a...........F', 'C....~~~....F', 'p....~~~....C', 'v...........f', 'C....~~~....X', 'CCDCC~~~LLCCC'] },
    { nom: 'Chacun son côté', twist: 'La cuisine est coupée en deux. Les tapis roulants emportent les aliments de gauche à droite.', plats: [0, 1, 2, 3], rythme: 1.15, patience: 1.15, pal: ['#e6e9f5', '#d3d8ec', '#5f6b95', '#9aa6cf', '#3f4a78'],
      plan: ['CtCsCCCCCaCCC', 'C....ooo....L', 'D....CCC....L', 'D....222....C', 'p....CCC....F', 'v....222....F', 'C....CCC....X', 'CCCCCCCCCCCDC'] },
    { nom: 'Le lac gelé', twist: 'Le sol glisse : freine avant le bord des trous.', plats: [2, 3, 4, 5], rythme: 0.95, patience: 1, pal: ['#e4f6fb', '#d2ecf5', '#6f8fa8', '#b5cfdf', '#2f6f93'],
      plan: ['CCtCsCCpCCvCC', 'C***********C', 'D***********F', 'D**~~~*~~~**F', 'a**~~~*~~~**f', 'C***********C', 'C***********X', 'CCCaCCLLCCDCC'] },
    { nom: 'Les ponts capricieux', twist: 'Un pont se retire quand l’autre s’ouvre. S’il clignote, dépêche-toi.', plats: [1, 2, 3, 5], rythme: 1.05, patience: 1.05, pal: ['#f7e6ee', '#edd2df', '#8a4f6d', '#c98fab', '#4d86a8'],
      plan: ['CCtCsC~~CFFCC', 'C.....~~....C', 'a.....==....D', 'C.....~~....D', 'p.....~~....C', 'f.....##....v', 'C.....~~....X', 'CCCDCC~~LLCCC'] },
    { nom: 'Le trottoir roulant', twist: 'Le sol avance tout seul, dans le sens des flèches. À contresens, c’est plus long.', plats: [2, 3, 4, 5], rythme: 0.95, patience: 1, pal: ['#fff0c9', '#f8e2a4', '#96702b', '#d9b45f', '#c58a2e'],
      plan: ['CCtCsCCpCCvCC', 'C→→→→→→→→→→↓C', 'D↑CCCCCCCCC↓F', 'D↑CCCCCCCCC↓F', 'C↑CCCCCCCCC↓f', 'C↑CCCCCCCCC↓C', 'C↑←←←←←←←←←←X', 'CCaCDCLLCCaCC'] },
    { nom: 'La panne de courant', twist: 'On ne voit qu’autour de soi, et la rue est toujours aussi passante.', plats: [2, 3, 4, 5, 6], rythme: 0.95, patience: 1, nuit: true, gens: [{ y: 5.3, s: 1 }, { y: 5.8, s: -1 }], pal: ['#e9dfd0', '#d9ccb8', '#6b5a49', '#a8927a', '#1b1a2e'],
      plan: ['CCtCCCDDCCCfC', 'C...........C', 'F.CCC...CCC.s', 'F.CCa...aCC.p', 'C.CCC...CCC.v', ':::::::::::::', 'C...........C', 'CXCLLCCCCCDCC'] },
    { nom: 'Le coup de feu', twist: 'Tout à la fois : eau, ponts, tapis, passants. Bon courage !', plats: [2, 3, 4, 5, 6], rythme: 0.95, patience: 1, gens: [{ x: 10.5, s: 1 }], pal: ['#fbd9d0', '#f2bfb2', '#8e2f2f', '#d06b5a', '#c2452d'],
      plan: ['CtCsCf~~Ca:CC', 'C.....~~..:.L', 'D.....==..:.L', 'D.....22..:.F', 'p.....##..:.F', 'v.....~~..:.C', 'C.....~~..:.X', 'CCaCCC~~CD:CC'] },
  ];
})();
