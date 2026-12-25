/* Fantômes de Pac-Man : le classique à la couleur du joueur, et vingt déguisements redessinés d'après l'image fournie par le propriétaire du site.
   Un déguisement se dessine en rectangles « x y l h » sur une grille de 28 × 28 (deux pixels par case du classique), de y = -8 à 27 : au-dessus de 0, chapeaux et antennes.
   [nom, corps, bord, dépassements, détails]. bord : '' = la couleur du dessous assombrie. Une couche [couleur, rectangles, 1] est aussi reflétée à droite.
   Seuls les dépassements sortent de la silhouette. */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {}), HAUT = 8;
  const SKINS = {
    deadpool: ['Deadpool', '#d0142f', '', [], [['#e8405a', '10 1 5 1,7 3 4 1'], ['#93091d', '13 4 2 20'], ['#120b10', '6 7 5 2,4 9 8 9,5 18 6 2,7 20 3 1', 1], ['#ffffff', '6 11 4 6,5 12 6 4', 1]]],
    link: ['Link', '#43a548', '', [['#c98f4e', '1 5 3 7', 1]], [['#7bd07a', '11 1 6 1,8 3 5 1'], ['#e88bb4', '5 6 18 4,4 9 4 6', 1], ['#c4608c', '6 9 16 1'], ['#f6c79c', '7 10 14 9,9 19 10 1'], ['#ffffff', '8 11 4 5', 1], ['#33200f', '10 11 2 5', 1], ['#c4714f', '12 17 4 1'], ['#c98f4e', '0 14 3 8', 1], ['#2c7532', '4 17 3 4', 1], ['#6e431c', '3 21 22 2'], ['#ffd84a', '12 20 4 4']]],
    melon: ['Orange mécanique', '#f8702a', '', [['#26262e', '6 -7 16 8,3 0 22 3']], [['#26262e', '6 0 16 2,2 1 24 2'], ['#4d4d5c', '6 -2 16 2,8 -6 3 3'], ['#d95514', '0 20 28 3'], ['#14141a', '6 6 6 1,4 7 10 2,3 9 12 6,4 15 10 2,6 17 6 1,2 6 2 1,1 9 2 1,2 17 2 1'], ['#ffffff', '6 8 6 8,5 9 8 6,18 8 6 8,17 9 8 6'], ['#16306e', '5 10 4 4,17 10 4 4']]],
    creeper: ['Creeper', '#52bd4a', '', [], [['#86dd79', '8 2 4 2,18 4 4 2,2 12 4 4,20 16 4 4,8 22 4 2,0 20 4 4,14 0 2 2,16 10 2 2'], ['#36963a', '4 6 2 2,16 2 2 2,22 12 4 2,4 16 2 4,18 22 4 2,24 20 2 4,12 6 4 2,2 24 2 2'], ['#0c170d', '6 8 6 5,11 13 3 9,9 16 3 7', 1]]],
    sonic: ['Sonic', '#2b50d8', '', [['#2b50d8', '4 -3 2 9,6 -1 2 5', 1], ['#2b50d8', '12 -2 4 2']], [['#f3c49d', '5 0 1 5,6 2 1 3', 1], ['#5f86ff', '11 1 6 2,9 3 5 1'], ['#f3c49d', '4 17 20 3,6 20 16 2,9 22 10 1'], ['#ffffff', '4 9 7 8,8 11 6 6', 1], ['#2b50d8', '10 7 4 3,12 10 2 2', 1], ['#1f9c48', '8 11 3 5', 1], ['#0b1016', '9 11 2 5', 1], ['#0b1016', '12 16 4 2'], ['#98583a', '10 20 8 1,18 19 1 1']]],
    superman: ['Superman', '#d3162f', '', [], [['#15151f', '0 0 28 8,2 8 4 4', 1], ['#3c4568', '9 2 5 1'], ['#f8d0ad', '5 8 18 8,4 11 20 4'], ['#15151f', '12 7 5 2,15 9 2 2,7 9 4 1', 1], ['#ffffff', '7 11 4 2', 1], ['#1f55d6', '9 11 2 2', 1], ['#b9604f', '11 14 6 1'], ['#2459d0', '3 16 22 5'], ['#ffd42e', '10 16 8 3,11 19 6 1,12 20 4 1'], ['#d3162f', '11 17 6 1,12 18 4 1,13 19 2 1'], ['#ffd42e', '3 21 22 2'], ['#a8781a', '12 21 4 2']]],
    batman: ['Batman', '#2b2e3a', '#3c4152', [['#2b2e3a', '5 -4 1 8,6 -2 2 6', 1]], [['#434859', '11 1 6 1,8 3 4 1'], ['#ffffff', '6 9 6 2,8 11 4 1', 1], ['#f0c49e', '7 13 14 5,9 18 10 1'], ['#17181f', '12 12 4 3'], ['#94604c', '11 16 6 1'], ['#ffd42e', '9 20 10 3,8 21 12 1'], ['#17181f', '10 21 8 1,10 20 1 1,17 20 1 1,13 20 2 2,13 22 2 1']]],
    reddit: ['Reddit', '#fbfbfd', '#7d8496', [['#a7adbb', '13 -4 2 5,14 -5 6 2'], ['#fbfbfd', '19 -7 5 5']], [['#dfe2ea', '2 21 24 2'], ['#ff4a12', '7 9 4 6,6 10 6 4', 1], ['#ffb199', '8 10 2 2', 1], ['#2a2b35', '7 17 2 2,9 19 2 1', 1], ['#2a2b35', '10 20 8 1']]],
    kirby: ['Kirby', '#ffa3c8', '', [], [['#ffc9df', '10 1 6 1,7 3 4 1'], ['#161a3a', '9 6 4 9', 1], ['#ffffff', '10 7 2 3', 1], ['#3565e0', '10 12 2 2', 1], ['#ff6d9f', '4 14 4 2', 1], ['#96173c', '12 16 4 4'], ['#ff6d9f', '13 18 2 2'], ['#d9265b', '0 22 28 6,0 21 10 1', 1], ['#ff5c88', '2 22 6 1', 1]]],
    tron: ['Tron', '#1c1e28', '#343a4d', [], [['#343949', '9 7 10 8,10 6 8 1'], ['#596178', '10 7 3 1,10 8 1 3'], ['#ffc94d', '6 3 2 1,8 4 2 1,10 5 4 1,8 15 3 3,2 15 5 1,1 16 1 6,9 18 1 4,10 22 1 4', 1], ['#1c1e28', '9 16 1 1', 1], ['#fff0b8', '12 5 4 1']]],
    champignon: ['Champignon', '#fffaf2', '#1d1418', [], [['#ea2430', '0 0 28 14'], ['#ff6b70', '8 3 3 1'], ['#ffffff', '10 4 8 7,9 5 10 5,1 9 4 5,1 10 5 3', 1], ['#1d1418', '0 14 28 2'], ['#ffe3c2', '3 16 22 7'], ['#1d1418', '9 17 3 5', 1], ['#ffffff', '10 18 1 2', 1]]],
    boo: ['Boo', '#ffffff', '#20202b', [], [['#e3e6f2', '3 21 22 2,22 13 3 8'], ['#20202b', '7 6 3 6,12 6 3 6'], ['#ffffff', '8 7 1 2,13 7 1 2'], ['#a30f22', '5 13 11 7,6 20 9 1'], ['#ff5b6c', '8 17 6 3'], ['#ffffff', '6 13 2 3,13 13 2 3,9 13 1 1,11 13 1 1'], ['#ffb6c6', '3 11 3 2,16 11 3 2'], ['#20202b', '20 10 4 1,24 11 1 4,21 15 3 1,19 11 1 1']]],
    charlie: ['Charlie', '#f9d8b0', '', [['#e2342c', '10 -4 8 5']], [['#ffffff', '0 0 28 5'], ['#ff7a70', '11 -3 3 1'], ['#e2342c', '10 0 8 1,2 5 24 3'], ['#6e3b1b', '2 8 24 2,2 10 3 4,7 10 2 1', 1], ['#1f1a1c', '7 11 6 6,6 12 8 4', 1], ['#ffffff', '7 12 6 4', 1], ['#1f1a1c', '9 13 2 2', 1], ['#e3a77c', '12 17 4 1'], ['#94492a', '8 18 1 1,9 19 2 1', 1], ['#94492a', '10 20 8 1'], ['#e2342c', '0 22 28 2,0 26 28 2'], ['#ffffff', '0 24 28 2']]],
    samus: ['Samus', '#d3203a', '', [], [['#f0586c', '12 1 4 7,7 4 3 3'], ['#96122a', '10 3 1 6,2 9 12 1,2 14 3 2,4 16 3 2,6 18 3 2,8 20 4 2', 1], ['#43cf92', '3 10 22 4,5 14 18 2,7 16 14 2,9 18 10 2,12 20 4 1'], ['#b9ffe0', '5 11 6 1,6 12 3 2,8 14 2 2'], ['#2b9a6a', '20 11 3 2,18 14 3 1,16 16 3 1'], ['#ffb13d', '12 22 4 1,1 20 3 2', 1]]],
    kratos: ['Kratos', '#ece5dc', '#7d7268', [], [['#fbf7f1', '9 2 6 2'], ['#b3202a', '18 3 4 3,17 5 4 3,18 8 5 1,19 13 4 4,20 17 2 3'], ['#33241f', '6 9 6 1,16 9 6 1'], ['#ffffff', '7 10 5 2,16 10 5 2'], ['#a0641f', '9 10 2 2,17 10 2 2'], ['#cbbfb2', '13 11 2 4,12 15 4 1'], ['#a77468', '8 6 1 3,8 12 1 3'], ['#33241f', '10 17 8 1,9 18 2 3,17 18 2 3,11 20 6 3,12 23 4 1'], ['#a65f55', '12 18 4 1']]],
    kodos: ['Kodos', '#a3c22f', '', [['#9fc3cb', '13 -4 2 5']], [['#c5ebf2', '0 0 28 19'], ['#93c93c', '9 3 10 15,7 5 14 11'], ['#b9e264', '9 4 3 1,8 6 1 4'], ['#ffffff', '11 4 6 11,10 5 8 9'], ['#d42b2b', '12 8 4 4'], ['#15151c', '13 8 2 4'], ['#40570f', '10 16 8 1'], ['#ffffff', '11 16 1 1,13 16 1 1,15 16 1 1'], ['#ffffff', '4 7 1 3,3 10 1 6'], ['#b9702a', '0 19 28 2'], ['#e39a4c', '2 19 10 1'], ['#7d9a1e', '6 21 2 4', 1]]],
    ironman: ['Iron Man', '#b3171f', '', [], [['#e04a4e', '7 3 3 1'], ['#ffcb4d', '8 4 4 2,5 6 9 8,4 9 2 5,6 14 8 4,8 18 6 4', 1], ['#fff0b0', '7 6 4 1'], ['#b3171f', '12 3 4 4,13 7 2 1'], ['#8f5f0e', '6 9 6 1,12 10 1 2', 1], ['#e8ffff', '6 10 6 2,7 12 4 1', 1], ['#d99a24', '7 14 1 4,8 18 1 3', 1], ['#8f5f0e', '10 18 8 1'], ['#d99a24', '11 20 6 1']]],
    vador: ['Dark Vador', '#22242e', '#363b4c', [], [['#4a5066', '8 2 5 1,6 4 2 3,5 7 1 2'], ['#343847', '13 0 2 10'], ['#0e0f14', '2 10 24 1,12 11 4 4'], ['#79819b', '5 12 6 5,6 11 5 6', 1], ['#c3cae0', '6 12 2 2', 1], ['#9aa2ba', '13 15 2 2,12 17 4 1,11 18 6 1,10 19 8 4'], ['#0e0f14', '12 18 1 5,10 19 1 1', 1], ['#c3cae0', '7 21 2 2', 1]]],
    trooper: ['Stormtrooper', '#f7f8fb', '#737b90', [], [['#ffffff', '9 2 6 2'], ['#d6dbe6', '2 20 5 3', 1], ['#262933', '2 8 24 1'], ['#14161c', '5 10 7 3,6 13 5 1', 1], ['#59657f', '6 10 2 1', 1], ['#a4adc2', '2 14 3 1,2 16 3 1', 1], ['#262933', '11 16 3 1,9 17 2 1,7 18 2 1', 1], ['#262933', '12 19 4 4'], ['#6b7488', '13 20 2 2'], ['#7d8599', '8 21 2 2', 1]]],
    bender: ['Bender', '#b3bfcc', '', [['#b3bfcc', '13 -5 2 6,12 -8 4 3']], [['#e3eaf2', '9 2 4 1,7 4 2 2'], ['#93a0af', '2 8 24 10'], ['#23272f', '4 9 20 8'], ['#fff7bf', '6 10 6 6', 1], ['#15161c', '8 12 3 3', 1], ['#23272f', '5 19 18 5,6 18 16 6'], ['#fff7bf', '6 19 16 4'], ['#23272f', '6 21 16 1,9 19 1 4,12 19 1 4', 1]]],
  };
  const CORPS = ['.....XXXX.....', '...XXXXXXXX...', '..XXXXXXXXXX..', '.XXXXXXXXXXXX.', '.XXXXXXXXXXXX.', '.XXXXXXXXXXXX.', 'XXXXXXXXXXXXXX', 'XXXXXXXXXXXXXX', 'XXXXXXXXXXXXXX', 'XXXXXXXXXXXXXX', 'XXXXXXXXXXXXXX', 'XXXXXXXXXXXXXX', 'XX.XXX..XXX.XX', 'X...XX..XX...X'], faits = {};
  const toile = (l, h, f) => { const v = document.createElement('canvas'); v.width = l; v.height = h; f(v.getContext('2d')); return v; };
  /** Classique (14 × 14), les yeux vers la direction de marche d. */
  const classique = (col, d) => toile(168, 168, (q) => {
    const R = (f, x, y, l, h) => { q.fillStyle = f; q.fillRect(x * 12, y * 12, l * 12, h * 12); };
    CORPS.forEach((l, y) => [...l].forEach((p, x) => { if (p === 'X') R(col, x, y, 1, 1); })); const ox = [2, 2, 1, 3][d], oy = [2, 4, 3, 3][d], [px, py] = [[1, 0], [1, 3], [0, 2], [2, 2]][d];
    for (const x of [ox, ox + 6]) { R('#f1f1f1', x + 1, oy, 2, 5); R('#f1f1f1', x, oy + 1, 4, 3); R('#0a1ee6', x + px, oy + py, 2, 2); }
  });
  const rvb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const deguise = (id, gris) => toile(168, (28 + HAUT) * 6, (q) => {
    const [, corps, bord, plus, traits] = SKINS[id], G = Array.from({ length: 28 + HAUT }, () => Array(28).fill(null)), la = (x, y) => (G[y] && G[y][x]) || null;
    const poser = ([col, l, miroir], libre) => { for (const r of l.split(',')) { const [x, y, w, h] = r.split(' ').map(Number); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) for (const k of miroir ? [i, 27 - i] : [i]) if (G[j + HAUT] && k >= 0 && k < 28 && (libre || la(k, j + HAUT))) G[j + HAUT][k] = col; } };
    CORPS.forEach((l, y) => [...l].forEach((p, x) => { if (p === 'X') for (const a of [0, 1]) for (const b of [0, 1]) G[y * 2 + b + HAUT][x * 2 + a] = corps; }));
    for (const p of plus) poser(p, true); for (const p of traits) poser(p);
    G.forEach((l, y) => l.forEach((col, x) => {
      if (!col) return; const cote = !la(x - 1, y) || !la(x + 1, y) || !la(x, y - 1) || !la(x, y + 1); let c = rvb(cote && bord ? bord : col); if (cote && !bord) c = c.map((v) => v * 0.55);
      if (gris) { const g = 75 + (c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11) * 0.55; c = [g, g + 2, g + 8]; } q.fillStyle = `rgb(${c.map(Math.round)})`; q.fillRect(x * 6, y * 6, 6, 6);
    }));
  });
  /** Dessine un fantôme centré en (0, 0), corps de 28 × 28. gris : vulnérable. */
  const dessiner = (c, id, col, d, gris) => {
    const S = SKINS[id], k = S ? id + !!gris : (gris ? '#8d919c' : col) + d, v = faits[k] || (faits[k] = S ? deguise(id, gris) : classique(gris ? '#8d919c' : col, d));
    if (S) c.drawImage(v, -14, -14 - HAUT, 28, 28 + HAUT); else c.drawImage(v, -14, -14, 28, 28);
  };
  GM.Fantomes = { SKINS, dessiner };
})();
