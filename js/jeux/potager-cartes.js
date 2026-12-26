/* La Bataille du Potager : les cartes. Tout est propre à ce jeu (bestioles, chiffres, dessins).
   g : genre (t troupe, b bâtiment, s sort) ; c : coût en sève ; hp, d : dégâts, cad : secondes entre deux coups, v : cases par seconde, p : portée au-delà du contact, r : rayon ;
   n : nombre ; air : vole ; vise : 'sol', 'tout' ou 'bat' (bâtiments seulement) ; z : rayon des dégâts de zone ; j : vitesse du projectile ; vie : durée d'un bâtiment (s). */
(function () {
  'use strict';
  const { GM } = window;
  const C = {
    scarabee: { n1: 'Scarabée bélier', g: 't', c: 5, hp: 2500, d: 165, cad: 1.6, v: 0.9, p: 0.2, r: 0.72, vise: 'bat', txt: 'Une forteresse sur pattes. Ignore les troupes et fonce sur les bâtiments.' },
    fourmis: { n1: 'Colonne de fourmis', g: 't', c: 3, n: 6, hp: 95, d: 44, cad: 0.9, v: 1.6, p: 0.15, r: 0.26, vise: 'sol', txt: 'Six fourmis qui submergent une cible isolée.' },
    mante: { n1: 'Mante faucheuse', g: 't', c: 4, hp: 880, d: 330, cad: 1.6, v: 1.3, p: 0.35, r: 0.42, vise: 'sol', txt: 'Peu de coups, mais chacun fait très mal.' },
    escargot: { n1: 'Escargot mortier', g: 't', c: 4, hp: 640, d: 135, cad: 1.9, v: 0.75, p: 5.2, r: 0.48, vise: 'sol', z: 1.4, j: 7, txt: 'Lance des boules de boue qui éclaboussent tout un groupe au sol.' },
    guepes: { n1: 'Trio de guêpes', g: 't', c: 3, n: 3, hp: 185, d: 72, cad: 1, v: 1.9, p: 0.2, r: 0.28, air: 1, vise: 'tout', txt: 'Rapides et volantes : les troupes au sol sans tir ne peuvent rien contre elles.' },
    libellule: { n1: 'Libellule archère', g: 't', c: 4, hp: 600, d: 112, cad: 1.1, v: 1.4, p: 3.8, r: 0.42, air: 1, vise: 'tout', j: 12, txt: 'Tire des épines depuis les airs, sur tout ce qui bouge.' },
    araignees: { n1: 'Sœurs fileuses', g: 't', c: 3, n: 2, hp: 270, d: 68, cad: 1.15, v: 1.1, p: 4.8, r: 0.33, vise: 'tout', j: 11, lent: 0.8, txt: 'Deux tireuses dont les fils ralentissent la cible.' },
    sauterelle: { n1: 'Sauterelle lancière', g: 't', c: 4, hp: 1000, d: 155, cad: 1.4, v: 1.4, p: 0.4, r: 0.45, vise: 'sol', saut: 1, elan: 2.5, txt: 'Saute par-dessus le ruisseau. Lancée, elle court plus vite et son premier coup est doublé.' },
    bourdon: { n1: 'Bourdon bombardier', g: 't', c: 5, hp: 1450, d: 400, cad: 3, v: 0.85, p: 0.2, r: 0.6, air: 1, vise: 'bat', z: 1.1, mort: { d: 150, z: 1.6 }, txt: 'Vole droit vers les bâtiments. Éclate quand il est abattu.' },
    millepattes: { n1: 'Mille-pattes', g: 't', c: 4, hp: 820, d: 112, cad: 0.85, v: 1.3, p: 0.2, r: 0.42, vise: 'sol', fils: ['bout', 2], txt: 'Vaincu, il se coupe en deux et continue le combat.' },
    luciole: { n1: 'Luciole soigneuse', g: 't', c: 3, hp: 500, d: 48, cad: 1, v: 1.1, p: 3.2, r: 0.35, air: 1, vise: 'tout', j: 10, soin: 42, txt: 'Sa lumière soigne sans arrêt les alliés proches.' },
    crapaud: { n1: 'Crapaud sauteur', g: 't', c: 6, hp: 2200, d: 215, cad: 1.7, v: 0.9, p: 0.5, r: 0.7, vise: 'sol', z: 1.2, chute: { d: 210, z: 2.2 }, txt: 'Écrase tout en atterrissant, puis balaie plusieurs ennemis à la fois.' },
    perceoreille: { n1: 'Perce-oreille', g: 't', c: 2, hp: 500, d: 92, cad: 1.1, v: 1.8, p: 0.2, r: 0.35, vise: 'sol', txt: 'Pas cher et rapide : parfait pour surprendre ou pour gagner du temps.' },
    cloporte: { n1: 'Cloporte roulant', g: 't', c: 3, hp: 1450, d: 82, cad: 1.2, v: 1.2, p: 0.2, r: 0.5, vise: 'sol', txt: 'Encaisse beaucoup pour son prix et protège ceux qui le suivent.' },
    taupe: { n1: 'Taupe sapeuse', g: 't', c: 3, hp: 760, d: 112, cad: 1.3, v: 1.1, p: 0.2, r: 0.45, vise: 'sol', partout: 1, tour: 0.45, txt: 'Creuse et ressort n’importe où sur le terrain. Dégâts réduits contre les tours.' },
    ronce: { n1: 'Ronce tireuse', g: 'b', c: 3, hp: 820, d: 60, cad: 0.65, v: 0, p: 5.3, r: 0.6, vise: 'sol', j: 14, vie: 30, txt: 'Une tourelle végétale qui crible les troupes au sol. Attire les casseurs de bâtiments.' },
    arrosoir: { n1: 'Arrosoir détraqué', g: 'b', c: 4, hp: 950, d: 92, cad: 1.5, v: 0, p: 5.3, r: 0.6, vise: 'tout', z: 1.2, j: 9, vie: 30, lent: 1, txt: 'Asperge le sol et les airs, et ralentit les trempés.' },
    fourmiliere: { n1: 'Fourmilière', g: 'b', c: 5, hp: 1050, d: 0, cad: 1, v: 0, p: 0, r: 0.75, vise: 'sol', vie: 38, pond: ['fourmi', 2, 5.5], fils: ['fourmi', 3], txt: 'Envoie deux fourmis toutes les 5,5 secondes, et trois quand elle s’écroule.' },
    grele: { n1: 'Averse de grêle', g: 's', c: 3, d: 180, z: 3.2, dl: 0.7, txt: 'Large zone, dégâts modérés : idéale contre les groupes.' },
    pomme: { n1: 'Pomme pourrie', g: 's', c: 4, d: 480, z: 1.9, dl: 1, pousse: 1, txt: 'Tombe du ciel, fait très mal et repousse les survivants.' },
    givre: { n1: 'Gel du matin', g: 's', c: 4, d: 70, z: 2.7, dl: 0.3, gel: 3, txt: 'Fige troupes et bâtiments ennemis pendant 3 secondes.' },
    bourrasque: { n1: 'Bourrasque', g: 's', c: 2, d: 65, z: 2.8, dl: 0.2, pousse: 3, txt: 'Renvoie les troupes ennemies vers leur camp.' },
    /* hors deck */
    fourmi: { n1: 'Fourmi', g: 't', hp: 95, d: 44, cad: 0.9, v: 1.6, p: 0.15, r: 0.26, vise: 'sol', cache: 1 },
    bout: { n1: 'Demi mille-pattes', g: 't', hp: 300, d: 62, cad: 0.85, v: 1.5, p: 0.2, r: 0.32, vise: 'sol', cache: 1 },
    champi: { n1: 'Champignon guetteur', g: 'b', hp: 1900, d: 62, cad: 0.8, v: 0, p: 6.2, r: 1.05, vise: 'tout', j: 13, tourelle: 1, cache: 1 },
    souche: { n1: 'Vieille Souche', g: 'b', hp: 3000, d: 74, cad: 0.95, v: 0, p: 5.8, r: 1.45, vise: 'tout', j: 11, tourelle: 2, cache: 1 },
  };
  const LISTE = Object.keys(C).filter((k) => !C[k].cache);
  const DECKS = [
    ['Rouleau compresseur', ['scarabee', 'luciole', 'araignees', 'mante', 'fourmis', 'grele', 'pomme', 'ronce']],
    ['Tout en l’air', ['bourdon', 'libellule', 'guepes', 'luciole', 'cloporte', 'arrosoir', 'bourrasque', 'pomme']],
    ['Vif comme l’éclair', ['sauterelle', 'perceoreille', 'fourmis', 'araignees', 'taupe', 'ronce', 'bourrasque', 'grele']],
    ['La grande invasion', ['fourmiliere', 'fourmis', 'millepattes', 'guepes', 'escargot', 'cloporte', 'givre', 'grele']],
    ['Les costauds', ['crapaud', 'mante', 'libellule', 'araignees', 'perceoreille', 'arrosoir', 'pomme', 'bourrasque']],
  ];
  /** Deck valable : huit cartes existantes et différentes. */
  const bon = (l) => Array.isArray(l) && l.length === 8 && new Set(l).size === 8 && l.every((k) => LISTE.includes(k));
  GM.Potager = { C, CLES: Object.keys(C), LISTE, DECKS, bon, W: 18, H: 28, RIV: [13, 15], PONTS: [4, 14], LARG: 1.15 };
  /** Position corrigée pour que l'équipe t puisse y poser la carte k. morts : [gauche, droite] vrais si le champignon ennemi de ce côté est tombé (gauche = petits x). */
  GM.Potager.ajuste = (k, t, morts, x, y) => {
    const P = GM.Potager, c = C[k]; x = Math.max(0.6, Math.min(P.W - 0.6, x)); y = Math.max(0.6, Math.min(P.H - 0.6, y)); if (c.g === 's') return [x, y];
    let Y = t ? P.H - y : y; const pont = P.PONTS.some((b) => Math.abs(b - x) < P.LARG - 0.2), ouvert = morts[x < P.W / 2 ? 0 : 1]; if (!c.partout) Y = Math.max(Y, ouvert ? 9 : P.RIV[1] + 0.3); if (!pont && !c.air && Y > P.RIV[0] - 0.3 && Y < P.RIV[1] + 0.3) Y = Y < 14 && (ouvert || c.partout) ? P.RIV[0] - 0.3 : P.RIV[1] + 0.3; return [x, t ? P.H - Y : Y];
  };
})();
