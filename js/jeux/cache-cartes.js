/* Cartes de Cache-Objets : un seul plan pour la 2D et la 3D. « d » = gros meubles fixes, « l » = objets copiables, « plus » = places parfois occupées. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U;
  const T = { caisse: 0, chaise: 1, plante: 2, tonneau: 3, lampe: 4, pile: 5, tabouret: 6, escabeau: 7, livre: 8, table: 9, globe: 10, carton: 11, poubelle: 12, chariot: 13 };
  const NOMS = ['Caisse', 'Chaise', 'Plante', 'Tonneau', 'Lampe', 'Pile de livres', 'Tabouret', 'Escabeau', 'Livre tombé', 'Table ronde', 'Globe', 'Carton', 'Poubelle', 'Chariot'];
  /** Encombrement au sol ; un livre tombé s'enjambe. */
  const RAYON = [0.5, 0.36, 0.36, 0.4, 0.3, 0.34, 0.28, 0.4, 0.3, 0.62, 0.34, 0.4, 0.3, 0.5], PASSE = [8], ROND = [2, 3, 4, 6, 9, 10, 12];
  const pieds = (e, h, col, z = 0) => [[e, e], [-e, e], [e, -e], [-e, -e]].map(([x, y]) => [x, y, z, 0.08, 0.08, h, col]);
  /* Boîtes [x, y, z, largeur, profondeur, hauteur, couleur], centrées en x et y. */
  const MOD = [
    [[0, 0, 0, 0.9, 0.9, 0.85, '#b07d48'], [0, 0, 0.32, 0.96, 0.96, 0.14, '#7a4f2a'], [0, 0, 0.85, 0.7, 0.12, 0.03, '#7a4f2a']],
    [...pieds(0.22, 0.45, '#6b3029'), [0, 0, 0.45, 0.58, 0.58, 0.09, '#b5533f'], [-0.25, 0, 0.54, 0.09, 0.58, 0.6, '#8f3b2f']],
    [[0, 0, 0, 0.45, 0.45, 0.4, '#c8663c'], [0, 0, 0.4, 0.75, 0.75, 0.35, '#3f8f4f'], [0.05, 0.05, 0.75, 0.5, 0.5, 0.35, '#57a85f'], [-0.05, 0, 1.1, 0.25, 0.25, 0.22, '#6fc16f']],
    [[0, 0, 0, 0.72, 0.72, 1.1, '#8d5b3a'], [0, 0, 0.18, 0.8, 0.8, 0.1, '#4a4e58'], [0, 0, 0.82, 0.8, 0.8, 0.1, '#4a4e58'], [0, 0, 1.1, 0.6, 0.6, 0.03, '#a87048']],
    [[0, 0, 0, 0.45, 0.45, 0.08, '#3d405b'], [0, 0, 0.08, 0.08, 0.08, 1.15, '#3d405b'], [0, 0, 1.2, 0.6, 0.6, 0.4, '#ffd97d']],
    [[0, 0, 0, 0.66, 0.5, 0.16, '#3a6ea5'], [0.03, 0, 0.16, 0.6, 0.46, 0.14, '#e8d8b0'], [-0.02, 0.02, 0.3, 0.54, 0.44, 0.16, '#9b2f4a'], [0, 0, 0.46, 0.46, 0.36, 0.12, '#4f8a6a']],
    [...pieds(0.15, 0.55, '#4a4e58'), [0, 0, 0.55, 0.5, 0.5, 0.12, '#d9a441']],
    [[-0.3, 0.24, 0, 0.07, 0.07, 1.25, '#9aa3ad'], [-0.3, -0.24, 0, 0.07, 0.07, 1.25, '#9aa3ad'], [0.32, 0, 0.3, 0.2, 0.5, 0.07, '#e07a3f'], [0.12, 0, 0.62, 0.2, 0.5, 0.07, '#e07a3f'], [-0.08, 0, 0.94, 0.2, 0.5, 0.07, '#e07a3f'], [-0.28, 0, 1.25, 0.24, 0.55, 0.07, '#c4612b'], [0.32, 0.24, 0, 0.07, 0.07, 0.3, '#9aa3ad'], [0.32, -0.24, 0, 0.07, 0.07, 0.3, '#9aa3ad']],
    [[0, 0, 0, 0.56, 0.4, 0.03, '#7a2f3f'], [0.13, 0, 0.03, 0.23, 0.34, 0.05, '#f4ead0'], [-0.13, 0, 0.03, 0.23, 0.34, 0.05, '#e9dcba']],
    [[0, 0, 0, 0.5, 0.5, 0.06, '#5a3b26'], [0, 0, 0.06, 0.14, 0.14, 0.64, '#5a3b26'], [0, 0, 0.7, 1.2, 1.2, 0.08, '#a8703f'], [0, 0, 0.78, 0.9, 0.9, 0.01, '#b98050']],
    [[0, 0, 0, 0.42, 0.42, 0.06, '#5a3b26'], [0, 0, 0.06, 0.1, 0.1, 0.4, '#5a3b26'], [0, 0, 0.46, 0.6, 0.6, 0.56, '#3f86b8'], [0.1, 0.08, 0.6, 0.36, 0.36, 0.44, '#6aa84f']],
    [[0, 0, 0, 0.72, 0.6, 0.5, '#c9a06a'], [0, 0, 0.5, 0.72, 0.12, 0.02, '#e8d3a8']],
    [[0, 0, 0, 0.5, 0.5, 0.65, '#5d6b75'], [0, 0, 0.65, 0.56, 0.56, 0.08, '#414c54']],
    [[0, 0, 0.18, 0.95, 0.6, 0.07, '#4d6a8a'], [-0.44, 0, 0.25, 0.06, 0.6, 0.75, '#4d6a8a'], [0.12, 0, 0.25, 0.5, 0.46, 0.34, '#c9a06a'], ...pieds(0.24, 0.18, '#222222')],
  ];

  /* ---------- Gros meubles : [genre, x, y, largeur, profondeur] (coin haut gauche) ---------- */
  const HAUT = { etagere: 1, rack: 1, mur: 1, tableau: 1 }, PLAT = { tapis: 1 };
  const LIVRES = ['#9b2f4a', '#3a6ea5', '#4f8a6a', '#d9a441', '#6b4f8a', '#c4612b', '#e8d8b0', '#2f4858'];
  /** Boîtes d'un meuble, en coordonnées de la carte : servent à la fois au plan et à la 3D. */
  function boites([g, x, y, w, d], n) {
    const cx = x + w / 2, cy = y + d / 2, r = U.seeded(n * 97 + 13), l = [], b = (a, c, z, p, q, h, col) => l.push([a, c, z, p, q, h, col]);
    if (g === 'tapis') { b(cx, cy, 0.005, w, d, 0.015, '#8c2f39'); b(cx, cy, 0.02, w - 0.5, d - 0.5, 0.01, '#d9b26f'); b(cx, cy, 0.03, w - 0.8, d - 0.8, 0.01, '#a23b47'); }
    if (g === 'mur') b(cx, cy, 0, w, d, 2.4, '#cdb48c');
    if (g === 'tableau') { b(cx, cy, 0.7, w, d, 1.4, '#7a4f2a'); b(cx + (w < d ? 0.06 : 0), cy + (w < d ? 0 : 0.06), 0.8, w < d ? w : w - 0.2, w < d ? d - 0.2 : d, 1.2, '#2c5a45'); }
    if (g === 'comptoir') { b(cx, cy, 0, w - 0.1, d - 0.1, 0.95, '#7b4a2d'); b(cx, cy, 0.95, w, d, 0.08, '#c98f55'); }
    if (g === 'fourneau') { b(cx, cy, 0, w, d, 0.95, '#8b949c'); const k = Math.max(1, Math.floor(w / 0.8)); for (let i = 0; i < k; i++) b(x + (i + 0.5) * w / k, cy, 0.95, 0.5, 0.5, 0.03, '#23272b'); }
    if (g === 'grandetable') { b(cx, cy, 0.68, w, d, 0.1, '#9a6437'); b(cx, cy, 0.78, w - 0.3, d - 0.3, 0.01, '#ad7443'); for (const [i, j] of [[0.15, 0.15], [w - 0.15, 0.15], [0.15, d - 0.15], [w - 0.15, d - 0.15]]) b(x + i, y + j, 0, 0.12, 0.12, 0.68, '#6b4326'); }
    if (g === 'etagere' || g === 'rack') {
      const long = w >= d, L = long ? w : d, E = long ? d : w, p = (u, v, z, lu, lv, h, col) => (long ? b(x + u, y + v, z, lu, lv, h, col) : b(x + v, y + u, z, lv, lu, h, col));
      if (g === 'etagere') {
        p(0.05, E / 2, 0, 0.1, E, 2.1, '#5a3b26'); p(L - 0.05, E / 2, 0, 0.1, E, 2.1, '#5a3b26'); p(L / 2, E / 2, 0, L, 0.08, 2.05, '#6b4a2f');
        for (const z of [0, 0.52, 1.04, 1.56]) { p(L / 2, E / 2, z, L, E, 0.06, '#7a5233'); for (const c of [0.26, 0.74]) for (let u = 0.12; u < L - 0.3;) { const k = Math.min(L - 0.1 - u, 0.3 + r() * 0.55); if (r() > 0.08) p(u + k / 2, E * c, z + 0.06, k - 0.03, E * 0.4, 0.3 + r() * 0.12, LIVRES[Math.floor(r() * 8)]); u += k; } }
      } else {
        for (const u of [0.06, L / 2, L - 0.06]) for (const v of [0.06, E - 0.06]) p(u, v, 0, 0.1, 0.1, 2.1, '#d9622b');
        for (const z of [0.12, 0.85, 1.58]) { p(L / 2, E / 2, z, L, E, 0.07, '#5d6b75'); for (let u = 0.2; u < L - 0.7;) { const k = 0.55 + r() * 0.35; if (r() > 0.25) p(u + k / 2, E / 2, z + 0.07, k - 0.08, E * 0.75, 0.35 + r() * 0.2, ['#c9a06a', '#b98a52', '#d8b683', '#8aa0ad'][Math.floor(r() * 4)]); u += k; } }
      }
    }
    return l;
  }

  /** Chaises (ou tabourets) tournées vers le centre d'une table. */
  const autour = (l, t, x, y, n, dist, a0 = 0) => { for (let k = 0; k < n; k++) { const a = a0 + (k / n) * 6.2832; l.push([x + Math.cos(a) * dist, y + Math.sin(a) * dist, t, a + Math.PI]); } };
  const HB = -Math.PI / 2, BA = Math.PI / 2; // regarde vers le haut, vers le bas du plan

  const CARTES = {
    bibliotheque() {
      const d = [], l = [], plus = [];
      for (const x of [2.2, 5.4, 8.6, 11.8]) d.push(['etagere', x, 1.6, 1, 5.4], ['etagere', x, 10.8, 1, 5.4]);
      d.push(['etagere', 16.5, 0, 9.5, 0.7], ['tapis', 16.3, 2.6, 10, 6.8], ['grandetable', 17.6, 4.4, 3.2, 1.4], ['grandetable', 22.2, 4.4, 3.2, 1.4], ['comptoir', 17, 12.6, 5, 0.9], ['comptoir', 21.1, 13.5, 0.9, 2.6]);
      for (const x of [18.4, 20, 23, 24.6]) l.push([x, 3.9, T.chaise, BA], [x, 6.3, T.chaise, HB]);
      l.push([19.2, 8.4, T.table, 0], [24, 8.4, T.table, 0]); autour(l, T.tabouret, 19.2, 8.4, 3, 1.05, 0.5); autour(l, T.tabouret, 24, 8.4, 3, 1.05, 1.6);
      l.push([4.3, 2.4, T.escabeau, 0], [7.5, 13, T.escabeau, 3.14], [10.7, 5.2, T.escabeau, 0], [13.9, 14.6, T.escabeau, 3.14], [16, 1.3, T.escabeau, -1.57]);
      l.push([4.2, 5.6, T.livre, 0.6], [7.2, 3.1, T.livre, 2.1], [7.6, 3.8, T.livre, 4], [10.4, 12.2, T.livre, 1.1], [4.4, 14.2, T.livre, 5.2], [13.6, 11.8, T.livre, 2.7], [1.2, 9.4, T.livre, 0.3], [18, 10.4, T.livre, 1.9]);
      l.push([1.1, 4, T.pile, 0.2], [1.1, 13.6, T.pile, 1.4], [10.8, 15.6, T.pile, 0.4], [26.8, 11, T.pile, 0.9], [15.6, 6.8, T.pile, 0.1]);
      l.push([1, 1, T.plante, 0], [1, 17, T.plante, 0], [27, 1.4, T.plante, 0], [27, 17, T.plante, 0], [15.4, 17, T.plante, 0], [15.2, 10.6, T.globe, 0], [27, 5.2, T.globe, 0], [16.8, 2.4, T.lampe, 0], [26.9, 8.6, T.lampe, 0], [21.6, 9.6, T.lampe, 0], [18.8, 14.4, T.chaise, HB], [19.9, 16.8, T.poubelle, 0], [23.6, 12.6, T.chariot, 0.3], [25, 15.6, T.carton, 0.5], [24.1, 16.4, T.carton, 0.1]);
      plus.push([7.4, 5.9, T.livre, 1], [13.8, 2.6, T.pile, 0.7], [4.2, 11.8, T.escabeau, 0], [10.6, 8.9, T.chariot, 0.1], [21.5, 6.8, T.livre, 2.2], [17.2, 16.6, T.pile, 0.3], [23.2, 11, T.tabouret, 0], [13.9, 5.8, T.tabouret, 0]);
      return { nom: 'La Bibliothèque', W: 28, H: 18, s: [14.6, 9], sol: ['#b98a5a', '#ad7e50'], mur: '#d8c4a0', d, l, plus };
    },
    restaurant() {
      const d = [['comptoir', 1.6, 5.4, 6.8, 0.9], ['fourneau', 1, 0, 4, 0.9], ['etagere', 5.4, 0, 3.4, 0.7], ['mur', 9.9, 0, 0.3, 3.4], ['tapis', 1.4, 10.6, 7, 5], ['grandetable', 2.8, 12.2, 4.2, 1.6]], l = [], plus = [];
      for (const x of [2.3, 3.7, 5.1, 6.5, 7.9]) l.push([x, 7, T.tabouret, 0]);
      for (const [x, y, a] of [[13, 3, 0], [18, 3, 0.785], [23, 3, 0], [12.6, 8.6, 0.785], [17.6, 8.6, 0], [22.8, 8.6, 0.785], [14.6, 13.8, 0], [20, 13.8, 0.785]]) { l.push([x, y, T.table, 0]); autour(l, T.chaise, x, y, 4, 1.05, a); }
      for (const x of [3.5, 4.9, 6.3]) l.push([x, 11.7, T.chaise, BA], [x, 14.3, T.chaise, HB]);
      l.push([1, 2.2, T.tonneau, 0], [1, 3.2, T.tonneau, 0], [8.9, 1.5, T.caisse, 0.1], [8.8, 2.7, T.caisse, 0], [6.2, 1.6, T.carton, 0.2], [0.8, 4.4, T.poubelle, 0], [9.2, 9.4, T.plante, 0], [0.8, 9.6, T.plante, 0], [0.8, 16.2, T.plante, 0], [25.2, 0.8, T.plante, 0], [25.2, 16.2, T.plante, 0], [11, 0.8, T.plante, 0], [15.5, 5.8, T.plante, 0], [20.4, 5.8, T.plante, 0], [8.9, 16.2, T.lampe, 0], [25.3, 5.8, T.lampe, 0], [11.4, 16.2, T.lampe, 0], [17.3, 16.2, T.chariot, 0], [25.2, 11.4, T.tonneau, 0], [23.4, 15.8, T.tonneau, 0], [15.4, 11, T.lampe, 0]);
      plus.push([10.6, 11.4, T.tabouret, 0], [20.2, 11, T.plante, 0], [3.4, 2.2, T.tabouret, 0], [24.6, 13.6, T.chaise, 3.14], [15.6, 0.8, T.chaise, BA], [20.6, 0.8, T.chaise, BA], [10.9, 5.6, T.chariot, 1.57], [7.4, 9.2, T.tonneau, 0]);
      return { nom: 'Le Restaurant', W: 26, H: 17, s: [10.2, 7.6], carreaux: 1, sol: ['#e6d8bf', '#c9b08c'], mur: '#c98f7a', d, l, plus };
    },
    ecole() {
      const d = [['tableau', 0, 5.2, 0.2, 6.4], ['grandetable', 2.4, 7, 1.2, 3], ['mur', 20.2, 0, 0.3, 5.6], ['mur', 20.2, 11.4, 0.3, 5.6], ['etagere', 25, 1.4, 1, 5.4], ['etagere', 25, 10.2, 1, 5.4], ['tapis', 21, 6, 3.6, 5]], l = [], plus = [];
      for (const x of [6.4, 10.6, 14.8]) for (const y of [2, 7.2, 12.4]) { d.push(['grandetable', x, y, 1, 2.6]); l.push([x + 1.5, y + 0.65, T.chaise, Math.PI], [x + 1.5, y + 1.95, T.chaise, Math.PI]); }
      l.push([1.6, 8.5, T.chaise, 0], [0.9, 1, T.plante, 0], [0.9, 16, T.plante, 0], [1, 13.2, T.globe, 0], [2.2, 15.9, T.poubelle, 0], [1, 3.4, T.escabeau, 0], [19.3, 1, T.plante, 0], [19.3, 15.9, T.poubelle, 0], [3.6, 1, T.pile, 0.2], [4.6, 15.9, T.carton, 0.2], [5.6, 16.1, T.carton, 1.3]);
      l.push([22.8, 8.5, T.table, 0]); autour(l, T.tabouret, 22.8, 8.5, 4, 1.05, 0.785);
      l.push([21.4, 1, T.caisse, 0], [21.4, 2.2, T.caisse, 0.1], [22.8, 1, T.carton, 0.4], [23.9, 5.4, T.escabeau, 3.14], [21.3, 4.4, T.pile, 0.3], [21.4, 15.8, T.globe, 0], [22.7, 16, T.pile, 1], [23.9, 13.6, T.livre, 0.8], [23.6, 3.2, T.livre, 2.4], [22, 12.8, T.livre, 1.4], [8.9, 11.2, T.livre, 0.4], [13.2, 5.8, T.livre, 2], [17.6, 10.9, T.livre, 1.1], [25.3, 8.5, T.lampe, 0], [21.2, 13.6, T.chariot, 1.57]);
      plus.push([9, 5.9, T.pile, 0.2], [13.2, 11, T.chaise, 1], [18.6, 5.8, T.tabouret, 0], [5.2, 6, T.livre, 0.3], [18.8, 12.6, T.globe, 0], [12.9, 16.1, T.carton, 0.3], [8.8, 0.9, T.caisse, 0.1], [4.9, 12, T.poubelle, 0]);
      return { nom: 'L’École', W: 26, H: 17, s: [18.7, 8.5], carreaux: 1, sol: ['#b9c4b4', '#a9b6a6'], mur: '#e3d9a8', d, l, plus };
    },
    entrepot() {
      const d = [], l = [], plus = [];
      for (const y of [2.6, 6.8, 11]) d.push(['rack', 3, y, 8.6, 1.1], ['rack', 17.6, y, 8.6, 1.1]);
      d.push(['comptoir', 26.6, 14.8, 0.9, 3.2], ['mur', 14.5, 0, 0.3, 4.6], ['mur', 14.5, 13.4, 0.3, 4.6]);
      const tas = (t, pts) => { for (const [x, y, a] of pts) l.push([x, y, t, a || 0]); };
      tas(T.caisse, [[1, 1], [2.1, 1], [1, 2.1], [13.7, 1], [13.7, 2.1], [29, 1], [29, 2.1], [8, 17], [9.1, 17], [10.2, 17, 0.1], [9.1, 15.9], [20, 17], [21.1, 17], [12.9, 9.2, 0.2], [1, 9.2]]);
      tas(T.tonneau, [[1, 16.9], [1.9, 16.9], [1, 16], [15.7, 17], [16.6, 17], [15.7, 16.1], [29, 8.6], [29, 9.6], [5.5, 5.6], [22, 9.6]]);
      tas(T.carton, [[4, 4.4, 0.2], [4.9, 4.5, 1], [9.6, 8.6, 0.3], [10.5, 8.7, 0.1], [19, 4.5, 0.4], [24.4, 8.7, 0.2], [25.3, 8.6, 1.2], [6.2, 13, 0.4], [20.2, 13, 0.1], [21, 13.2, 0.9], [24, 1, 0.2], [24.9, 1, 0], [6, 1, 0.3], [16, 1, 0.2]]);
      tas(T.chariot, [[8.5, 5.4, 0], [16, 6.2, 1.57], [23.6, 5.4, 3.14], [12.6, 14.6, 0.4], [18.4, 14.8, 0.1]]);
      tas(T.escabeau, [[10.8, 4.6, 1.57], [7, 9.6, -1.57], [25.6, 4.6, 1.57], [18.6, 9.6, -1.57]]);
      l.push([28.6, 16.4, T.tabouret, 0], [28.9, 13.6, T.poubelle, 0], [1, 5, T.poubelle, 0], [13.5, 17, T.poubelle, 0], [4.4, 15.8, T.table, 0], [28.9, 17.1, T.plante, 0]); autour(l, T.chaise, 4.4, 15.8, 3, 1.05, 0.5);
      plus.push([12.8, 5.8, T.caisse, 0], [16.3, 11.6, T.tonneau, 0], [23, 16.6, T.caisse, 0.1], [27.6, 5, T.carton, 0.5], [1.2, 12.4, T.caisse, 0], [6.6, 16.8, T.tonneau, 0], [18.2, 1, T.tonneau, 0], [24.6, 13.2, T.escabeau, 1.57]);
      return { nom: 'L’Entrepôt', W: 30, H: 18, s: [14.6, 9], sol: ['#a7a9a6', '#9b9d9b'], mur: '#8c9aa3', d, l, plus };
    },
  };

  /** Pose la carte. Même graine chez tous : rien d'autre que la graine ne voyage sur le réseau. */
  function monter(id, seed, variante) {
    const m = (CARTES[id] || CARTES.bibliotheque)(), r = U.seeded(seed); m.vides = [];
    if (variante) {
      const l = [];
      for (const o of m.l) {
        const a = r(), b = r(), c = r(), e = r();
        if (a < 0.17 && o[2] !== T.table) { m.vides.push(o); continue; }
        if ([T.chaise, T.pile, T.tabouret, T.livre, T.carton].includes(o[2])) l.push([o[0] + (b - 0.5) * 0.16, o[1] + (c - 0.5) * 0.16, o[2], o[3] + (e - 0.5) * 0.5]); else l.push(o);
      }
      for (const o of m.plus) (r() < 0.4 ? l : m.vides).push(o);
      m.l = l;
    } else m.vides = m.plus;
    m.boites = m.d.map(boites); m.durs = m.d.filter((q) => !PLAT[q[0]]); m.hauts = m.d.filter((q) => HAUT[q[0]]);
    return m;
  }
  /** Ligne coupée par un mur ou une étagère ? */
  const coupe = (m, x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.12); for (let k = 1; k < n; k++) { const x = x0 + ((x1 - x0) * k) / n, y = y0 + ((y1 - y0) * k) / n; if (m.hauts.some(([, a, b, w, d]) => x > a && x < a + w && y > b && y < b + d)) return true; } return false; };

  /* ---------- Chemins des bots : grille de demi-cases ---------- */
  const P = 0.4;
  function grille(m, r) {
    const nx = Math.floor(m.W / P), ny = Math.floor(m.H / P), g = new Uint8Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = (i + 0.5) * P, y = (j + 0.5) * P;
      g[i + j * nx] = x > r && y > r && x < m.W - r && y < m.H - r && !m.durs.some(([, a, b, w, d]) => Math.hypot(x - U.clamp(x, a, a + w), y - U.clamp(y, b, b + d)) < r) && !m.l.some((o) => !PASSE.includes(o[2]) && Math.hypot(x - o[0], y - o[1]) < r + RAYON[o[2]]) ? 1 : 0;
    }
    // seules comptent les cases reliées au point de départ
    const G = { nx, ny, g }, D = champ(G, m.s[0], m.s[1]); for (let k = 0; k < g.length; k++) if (D[k] < 0) g[k] = 0;
    return G;
  }
  const pres = (G, x, y) => { let b = -1, bd = 1e9; for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) if (G.g[i + j * G.nx]) { const d = ((i + 0.5) * P - x) ** 2 + ((j + 0.5) * P - y) ** 2; if (d < bd) { bd = d; b = i + j * G.nx; } } return b; };
  /** Nombre de pas de chaque case jusqu'au but (-1 : inaccessible). */
  function champ(G, x, y) {
    const D = new Int16Array(G.g.length).fill(-1), k0 = pres(G, x, y); if (k0 < 0) return D; const q = [k0]; D[k0] = 0;
    for (let n = 0; n < q.length; n++) { const k = q[n], i = k % G.nx; for (const [s, ok] of [[-1, i > 0], [1, i < G.nx - 1], [-G.nx, k >= G.nx], [G.nx, k < G.g.length - G.nx]]) if (ok && G.g[k + s] && D[k + s] < 0) { D[k + s] = D[k] + 1; q.push(k + s); } }
    return D;
  }
  /** Direction à prendre pour descendre le champ ; null une fois arrivé. */
  function suivre(G, D, x, y) {
    const i = U.clamp(Math.floor(x / P), 0, G.nx - 1), j = U.clamp(Math.floor(y / P), 0, G.ny - 1); let k = i + j * G.nx, b = k;
    if (!G.g[k]) b = pres(G, x, y);
    else { if (D[k] <= 0) return null; let v = D[k]; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const a = i + p, c = j + q, z = a + c * G.nx; if ((!p && !q) || a < 0 || c < 0 || a >= G.nx || c >= G.ny || !G.g[z] || D[z] < 0 || !G.g[i + c * G.nx] || !G.g[a + j * G.nx]) continue; if (D[z] < v) { v = D[z]; b = z; } } }
    const dx = ((b % G.nx) + 0.5) * P - x, dy = (Math.floor(b / G.nx) + 0.5) * P - y, n = Math.hypot(dx, dy) || 1; return [dx / n, dy / n];
  }
  GM.CC = { T, NOMS, RAYON, PASSE, ROND, MOD, CARTES, monter, coupe, grille, champ, suivre, pres, P };
})();
