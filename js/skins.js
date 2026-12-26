/* Skins des jeux en 2D : chapeaux, motifs, vaisseaux, marteaux, couleurs. Choisis dans le salon comme les personnages de Belek (js/main.js).
   Le corps garde la couleur du joueur, ou celle de l'équipe (C.col) ; le skin ajoute une forme, un motif ou un accessoire.
   Une série = { PERSOS, valide, img, nomPerso, mots } ; couleur(id) : le skin EST la couleur ; multi(id) : porté par plusieurs joueurs à la fois. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, N = '#1f1b2a', B = '#fff', OR = '#ffc93d', TAU = 6.2832, SK = (GM.Skins = { series: {} });
  const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), P2 = {}, P = (d) => P2[d] || (P2[d] = new Path2D(d));
  /** Pièces [couleur, tracé SVG, sans contour ?] ; '*' : la couleur du joueur. */
  const pieces = (c, l, col, lw) => { c.lineJoin = c.lineCap = 'round'; c.strokeStyle = N; c.lineWidth = lw; for (const [f, d, nu] of l) { if (f) { c.fillStyle = f === '*' ? col : f; c.fill(P(d)); } if (!nu) c.stroke(P(d)); } };

  /* ---------- Chapeaux : tête = cercle de rayon 1 centré en (0, 0) ---------- */
  const BORD = 'M-1.2-.58a1.2.24 0 1 0 2.4 0a1.2.24 0 1 0-2.4 0z', rond = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
  const CHAP = {
    rien: ['Sans chapeau', 0, []],
    haut: ['Haut-de-forme', 0.95, [['#2b2b3a', BORD], ['#2b2b3a', 'M-.68-.6L-.76-1.8Q0-1.98.76-1.8L.68-.6Q0-.42-.68-.6z'], ['#e0394a', 'M-.69-.66L-.71-.94Q0-.76.71-.94L.69-.66Q0-.46-.69-.66z']]],
    cowboy: ['Cow-boy', 0.75, [['#9a6236', 'M-1.5-.95Q-1.2-.42 0-.42T1.5-.95Q1.25-.2 0-.2T-1.5-.95z'], ['#9a6236', 'M-.72-.52Q-.8-1.5-.42-1.62Q0-1.4.42-1.62Q.8-1.5.72-.52Q0-.36-.72-.52z'], ['#5a331a', 'M-.74-.6L-.76-.84Q0-.66.76-.84L.74-.6Q0-.42-.74-.6z']]],
    couronne: ['Couronne', 0.6, [[OR, 'M-.78-.5L-.92-1.5L-.46-1.06L0-1.66L.46-1.06L.92-1.5L.78-.5Q0-.3-.78-.5z'], ['#e0394a', rond(0, -0.8, 0.14)], ['#3aa0ff', rond(-0.48, -0.74, 0.1)], ['#3aa0ff', rond(0.48, -0.74, 0.1)]]],
    toque: ['Toque', 0.95, [[B, 'M-.62-.55L-.6-1.15Q-1.15-1.2-1.02-1.6Q-.85-1.95-.45-1.78Q0-2.15.45-1.78Q.85-1.95 1.02-1.6Q1.15-1.2.6-1.15L.62-.55Q0-.38-.62-.55z'], [null, 'M-.6-.85Q0-.68.6-.85']]],
    sorcier: ['Sorcier', 1.2, [['#5b3fa8', 'M-.72-.55Q-.4-1.5-.1-2.05Q.35-2.2.62-1.9Q.25-1.85.3-1.55L.72-.55z'], ['#5b3fa8', BORD], [OR, 'M-.14-1.2l.1.22.24.03-.18.16.05.24-.21-.12-.21.12.05-.24-.18-.16.24-.03z', 1], [OR, rond(0.32, -0.8, 0.09), 1]]],
    pirate: ['Pirate', 0.7, [['#23232f', 'M-1.35-.72Q-1-.3 0-.36Q1-.3 1.35-.72Q.95-.9.7-1.4Q0-1.85-.7-1.4Q-.95-.9-1.35-.72z'], [B, rond(0, -1.02, 0.24), 1], [B, 'M-.42-.62L.42-.78M-.42-.78L.42-.62', 1], ['#23232f', rond(-0.09, -1.03, 0.065), 1], ['#23232f', rond(0.09, -1.03, 0.065), 1]]],
    viking: ['Viking', 0.65, [['#fff3d6', 'M-.78-.8Q-1.5-.85-1.42-1.72Q-1.1-1.25-.62-1.18z'], ['#fff3d6', 'M.78-.8Q1.5-.85 1.42-1.72Q1.1-1.25.62-1.18z'], ['#aab3bf', 'M-.9-.5Q-.88-1.5 0-1.5T.9-.5Q0-.3-.9-.5z'], [OR, 'M-.92-.46L-.9-.72Q0-.5.9-.72L.92-.46Q0-.22-.92-.46z']]],
    fete: ['Chapeau de fête', 1.05, [['#ff5fa2', 'M-.6-.62L0-2L.6-.62Q0-.42-.6-.62z'], ['#ffe066', 'M-.42-1.02Q0-.88.42-1.02L.3-1.3Q0-1.2-.3-1.3z', 1], [null, 'M-.6-.62L0-2L.6-.62Q0-.42-.6-.62z'], ['#3ddbd9', rond(0, -2, 0.2)]]],
    casquette: ['Casquette', 0.45, [['*', 'M-.88-.5Q-.88-1.42 0-1.42T.88-.5Q0-.35-.88-.5z'], [B, 'M.3-.5Q.95-.78 1.6-.52Q1.62-.3 1.3-.3Q.8-.42.3-.38z'], [B, rond(0, -1.42, 0.1)], [null, 'M0-1.4Q-.35-1-.3-.45M0-1.4Q.35-1 .3-.45']]],
    sombrero: ['Sombrero', 0.75, [['#e6a13a', 'M-1.75-.78a1.75.42 0 1 0 3.5 0a1.75.42 0 1 0-3.5 0z'], ['#e0394a', 'M-1.5-.8a1.5.3 0 1 0 3 0a1.5.3 0 1 0-3 0z', 1], ['#e6a13a', 'M-.62-.78Q-.5-1.75 0-1.75T.62-.78Q0-.6-.62-.78z'], ['#2f9e6e', 'M-.6-.86L-.55-1.1Q0-.95.55-1.1L.6-.86Q0-.7-.6-.86z']]],
    noel: ['Bonnet de Noël', 0.7, [['#e0394a', 'M-.8-.62Q-.6-1.7.25-1.72Q1.15-1.6 1.28-.72Q1-1.12.74-1.1L.8-.62z'], [B, 'M-.95-.68Q0-.5.95-.68Q1.08-.42.92-.32Q0-.14-.92-.32Q-1.08-.42-.95-.68z'], [B, rond(1.26, -0.62, 0.2)]]],
    helice: ['Casquette à hélice', 0.85, [['#3aa0ff', 'M-.88-.5Q-.88-1.42 0-1.42V-.4Q-.5-.4-.88-.5z'], ['#ffe066', 'M.88-.5Q.88-1.42 0-1.42V-.4Q.5-.4.88-.5z'], [null, 'M0-1.42V-1.72'], ['#e0394a', 'M0-1.72Q-.5-2-.9-1.76Q-.5-1.55 0-1.72Q.5-1.55.9-1.76Q.5-2 0-1.72z']]],
    lapin: ['Oreilles de lapin', 1.05, [[B, 'M-.55-.75Q-.95-1.9-.55-2.05Q-.15-1.95-.12-.92z'], [B, 'M.55-.75Q.95-1.9.55-2.05Q.15-1.95.12-.92z'], ['#ff9fbe', 'M-.46-.95Q-.68-1.75-.52-1.82Q-.32-1.7-.26-1z', 1], ['#ff9fbe', 'M.46-.95Q.68-1.75.52-1.82Q.32-1.7.26-1z', 1]]],
    diable: ['Cornes de diable', 0.55, [['#e0394a', 'M-.82-.55Q-1.25-1-.95-1.65Q-.8-1.15-.35-.93z'], ['#e0394a', 'M.82-.55Q1.25-1 .95-1.65Q.8-1.15.35-.93z']]],
    aureole: ['Auréole', 0.65, [[OR, 'M-.8-1.42a.8.26 0 1 0 1.6 0a.8.26 0 1 0-1.6 0zM-.5-1.42a.5.12 0 1 1 1 0a.5.12 0 1 1-1 0z']]],
    champignon: ['Champignon', 0.75, [['#e0394a', 'M-1.2-.5Q-1.15-1.75 0-1.75T1.2-.5Q0-.2-1.2-.5z'], [B, rond(0, -1.25, 0.25), 1], [B, rond(-0.68, -0.85, 0.19), 1], [B, rond(0.68, -0.85, 0.19), 1]]],
    canard: ['Canard', 0.75, [['#ffd43b', 'M-.75-.72Q-1.2-1-1-1.3Q-.6-1.1-.2-1.2Q-.3-1.85.2-1.85T.68-1.35Q.62-1.15.72-1.05Q.85-.72.4-.6Q-.3-.45-.75-.72z'], ['#ff8c2e', 'M.62-1.5Q1.05-1.5 1.05-1.35T.64-1.24z'], [N, rond(0.32, -1.5, 0.07), 1]]],
  };
  SK.chapeau = (c, id, x, y, r, col) => { const h = CHAP[id]; if (!has(CHAP, id) || !h[2].length) return; c.save(); c.translate(x, y); c.scale(r, r); pieces(c, h[2], col || '#3aa0ff', Math.min(0.13, 2 / r)); c.restore(); };
  /** De combien relever ce qui est écrit au-dessus d'une tête de rayon r. */
  SK.haut = (id, r) => (has(CHAP, id) ? CHAP[id][1] * r : 0);

  /* ---------- Motifs : rectangle w × h centré, avant vers la droite, déjà rempli de la couleur ---------- */
  const etoile = (c, x, y, r) => { c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * 0.6283 - 1.571, q = k % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); };
  const coeur = (c, x, y, r) => { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.7, y - r * 0.2, x - r * 0.7, y - r * 1.2, x, y - r * 0.35); c.bezierCurveTo(x + r * 0.7, y - r * 1.2, x + r * 1.7, y - r * 0.2, x, y + r); c.fill(); };
  /** Points répartis sur la surface, en quinconce. */
  const grille = (w, h, p, f) => { const nx = Math.ceil(w / p / 2), ny = Math.ceil(h / p / 2); for (let j = -ny; j <= ny; j++) for (let i = -nx; i <= nx; i++) f((i + (j & 1) / 2) * p, j * p * 0.8, i + j * 3); };
  const MOTIF = {
    uni: ['Uni', () => {}],
    course: ['Bandes de course', (c, w, h) => { c.fillStyle = B; c.fillRect(-w, -h * 0.2, w * 2, h * 0.14); c.fillRect(-w, h * 0.06, w * 2, h * 0.14); }],
    zebre: ['Zèbre', (c, w, h, u) => { c.strokeStyle = 'rgba(20,18,28,.85)'; c.lineWidth = u * 0.13; for (let x = -w; x < w; x += u * 0.36) { c.beginPath(); c.moveTo(x, -h); c.quadraticCurveTo(x + u * 0.3, 0, x - u * 0.05, h); c.stroke(); } }],
    damier: ['Damier', (c, w, h, u) => { const s = u * 0.25; for (let i = 0; i < 2; i++) for (let j = -4; j < 4; j++) { c.fillStyle = (i + j) & 1 ? B : N; c.fillRect(-w / 2 + i * s, j * s, s + 0.2, s + 0.2); } }],
    etoiles: ['Étoiles', (c, w, h, u) => { c.fillStyle = B; grille(w, h, u * 0.48, (x, y) => etoile(c, x, y, u * 0.15)); }],
    flammes: ['Flammes', (c, w, h, u) => { for (const [f, k] of [['#ff7a1a', 1], ['#ffd43b', 0.6]]) { c.fillStyle = f; c.beginPath(); c.moveTo(w / 2 + 1, -h / 2 - 1); for (let i = 0; i < 4; i++) { const y = -h / 2 + (i + 0.5) * h / 4; c.lineTo(w / 2 - w * (i % 2 ? 0.75 : 0.5) * k, y); c.lineTo(w / 2 - w * 0.12 * k, y + h / 8); } c.lineTo(w / 2 + 1, h / 2 + 1); c.fill(); } }],
    camo: ['Camouflage', (c, w, h, u, col) => { const r = U.seeded(7); for (let k = 0; k < 16; k++) { c.fillStyle = U.shade(col, [-0.45, 0.35, -0.25][k % 3]); c.beginPath(); c.ellipse((r() - 0.5) * w, (r() - 0.5) * h, u * (0.12 + r() * 0.13), u * 0.1, r() * 3, 0, 7); c.fill(); } }],
    pois: ['Pois', (c, w, h, u) => { c.fillStyle = B; grille(w, h, u * 0.4, (x, y) => { U.circ(c, x, y, u * 0.1); c.fill(); }); }],
    eclair: ['Éclair', (c, w, h, u) => { c.fillStyle = '#ffe14d'; c.strokeStyle = N; c.lineWidth = u * 0.05; c.beginPath(); for (const [x, y] of [[-0.48, -0.1], [0.06, -0.36], [-0.02, -0.08], [0.48, -0.12], [-0.08, 0.38], [0.02, 0.08]]) c.lineTo(x * w * 0.95, y * h); c.closePath(); c.fill(); c.stroke(); }],
    coeurs: ['Cœurs', (c, w, h, u) => { c.fillStyle = '#ff4d8d'; c.strokeStyle = B; c.lineWidth = u * 0.06; grille(w, h, u * 0.5, (x, y) => { coeur(c, x, y, u * 0.13); c.stroke(); }); }],
    crane: ['Tête de mort', (c, w, h, u) => { c.save(); if (w > h * 1.5 && w < h * 2) c.translate(w * 0.24, 0); c.scale(u, u); c.strokeStyle = B; c.lineWidth = 0.11; c.lineCap = 'round'; c.beginPath(); c.moveTo(-0.36, -0.3); c.lineTo(0.36, 0.34); c.moveTo(0.36, -0.3); c.lineTo(-0.36, 0.34); c.stroke(); c.fillStyle = B; U.circ(c, 0, -0.06, 0.26); c.fill(); c.fillRect(-0.13, 0.08, 0.26, 0.2); c.fillStyle = N; for (const s of [-0.1, 0.1]) { U.circ(c, s, -0.05, 0.075); c.fill(); } c.fillRect(-0.02, 0.05, 0.04, 0.07); c.fillRect(-0.06, 0.18, 0.025, 0.1); c.fillRect(0.035, 0.18, 0.025, 0.1); c.restore(); }],
    fleurs: ['Fleurs', (c, w, h, u) => { grille(w, h, u * 0.52, (x, y) => { c.fillStyle = B; for (let k = 0; k < 5; k++) { U.circ(c, x + Math.cos(k * 1.257) * u * 0.1, y + Math.sin(k * 1.257) * u * 0.1, u * 0.075); c.fill(); } c.fillStyle = OR; U.circ(c, x, y, u * 0.065); c.fill(); }); }],
    abeille: ['Abeille', (c, w, h, u) => { c.fillStyle = N; for (let x = -w * 0.38; x < w / 2; x += w * 0.3) c.fillRect(x, -h, w * 0.14, h * 2); }],
    requin: ['Requin', (c, w, h, u) => { c.fillStyle = N; c.beginPath(); c.arc(w * 0.62, 0, h * 0.62, 0, 7); c.fill(); c.fillStyle = B; for (let k = -2; k < 3; k++) { const a = Math.PI + k * 0.42, r = h * 0.62; c.beginPath(); c.moveTo(w * 0.62 + Math.cos(a - 0.2) * r, Math.sin(a - 0.2) * r); c.lineTo(w * 0.62 + Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); c.lineTo(w * 0.62 + Math.cos(a + 0.2) * r, Math.sin(a + 0.2) * r); c.fill(); } for (const s of [-1, 1]) { c.fillStyle = B; U.circ(c, -w * 0.1, s * h * 0.3, u * 0.12); c.fill(); c.fillStyle = N; U.circ(c, -w * 0.07, s * h * 0.3, u * 0.06); c.fill(); } }],
    circuit: ['Circuit', (c, w, h, u) => { c.strokeStyle = c.fillStyle = '#8ffcff'; c.lineWidth = u * 0.06; for (const s of [-1, 1]) for (const [a, b, d] of [[-0.5, 0.1, 0.35], [-0.5, -0.12, 0.12]]) { c.beginPath(); c.moveTo(a * w, s * d * h); c.lineTo((b - 0.12) * w, s * d * h); c.lineTo(b * w, s * d * h * 0.5); c.lineTo((b + 0.28) * w, s * d * h * 0.5); c.stroke(); U.circ(c, (b + 0.28) * w, s * d * h * 0.5, u * 0.07); c.fill(); } }],
    arc: ['Arc-en-ciel', (c, w, h, u) => { ['#ff5252', '#ffb52e', '#ffe94d', '#4cd97b', '#45b6ff', '#a66bff'].forEach((f, k) => { c.fillStyle = f; c.fillRect(-w, -h * 0.27 + k * h * 0.09, w * 2, h * 0.095); }); }],
  };
  /** forme(c) trace le contour à remplir : la couleur d'abord, le motif par-dessus. */
  SK.motif = (c, id, w, h, col, forme) => { c.save(); forme(c); c.fillStyle = col; c.fill(); if (has(MOTIF, id) && id !== 'uni') { c.clip(); MOTIF[id][1](c, w, h, Math.min(w, h), col); } c.restore(); };

  /* ---------- Objets des jeux, dessinés pareil dans la partie et dans le salon ---------- */
  SK.char = (c, id, col) => {
    c.fillStyle = '#2b2a25'; U.rr(c, -18, -16, 36, 8, 3); c.fill(); U.rr(c, -18, 8, 36, 8, 3); c.fill();
    SK.motif(c, id === 'crane' ? 'uni' : id, 32, 22, col, () => U.rr(c, -16, -11, 32, 22, 4)); c.strokeStyle = U.shade(col, -0.45); c.lineWidth = 1.2; U.rr(c, -16, -11, 32, 22, 4); c.stroke();
    c.fillStyle = U.shade(col, -0.35); c.fillRect(4, -3, 22, 6); U.circ(c, 0, 0, id === 'uni' || id === 'crane' ? 9 : 6.5); c.fill(); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1; c.stroke(); if (id === 'crane') MOTIF.crane[1](c, 18, 18, 18);
  };
  SK.kart = (c, id, col) => {
    c.fillStyle = '#1b1b22'; for (const [x, y] of [[-17, -19], [10, -19], [-17, 11], [10, 11]]) { U.rr(c, x, y, 13, 8, 3); c.fill(); }
    SK.motif(c, id, 50, 28, col, () => U.rr(c, -25, -14, 50, 28, 9)); c.fillStyle = U.shade(col, -0.35); c.fillRect(-25, -14, 7, 28); if (!id || id === 'uni') { c.fillStyle = B; c.fillRect(-10, -3, 32, 6); }
    c.fillStyle = '#ffe0c2'; U.circ(c, -4, 0, 8); c.fill(); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5; c.stroke();
  };
  SK.toupie = (c, id, col, r) => { SK.motif(c, id, r * 2, r * 2, col, () => U.circ(c, 0, 0, r)); c.fillStyle = U.shade(col, -0.35); for (let k = 0; k < 3; k++) { c.rotate(2.0944); c.beginPath(); c.arc(0, 0, r, 0, 0.55); c.arc(0, 0, r * 0.62, 0.55, 0, true); c.fill(); } };
  SK.palet = (c, id, col, r) => { c.fillStyle = U.shade(col, -0.25); U.circ(c, 0, 0, r); c.fill(); SK.motif(c, id, r * 2 - 14, r * 2 - 14, col, () => U.circ(c, 0, 0, r - 7)); if (!id || id === 'uni') { c.fillStyle = U.shade(col, 0.35); U.circ(c, 0, -2, r * 0.38); c.fill(); } };
  SK.raquette = (c, id, col, h) => { c.save(); c.rotate(-Math.PI / 2); SK.motif(c, id, h, 18, col, () => U.rr(c, -h / 2, -9, h, 18, 9)); c.restore(); };
  SK.couteau = (c, id, col) => { c.fillStyle = '#d5dade'; c.strokeStyle = '#2c1a10'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(9, 16); c.lineTo(9, 62); c.lineTo(-9, 62); c.lineTo(-9, 16); c.closePath(); c.fill(); c.stroke(); c.save(); c.translate(0, 86); c.rotate(Math.PI / 2); SK.motif(c, id, 48, 22, col, () => U.rr(c, -24, -11, 48, 22, 6)); c.restore(); U.rr(c, -11, 62, 22, 48, 6); c.stroke(); };
  SK.balle = (c, id, col, r) => { SK.motif(c, id, r * 2, r * 2, col, () => U.circ(c, 0, 0, r)); };

  /* Vaisseaux : nez en haut, 48 de large environ */
  const COCK = ['#d8fbff', rond(0, -3, 5.5)], NEF = {
    delta: ['Classique', [['*', 'M0-24Q12-6 10 6L23 17L8 16H-8L-23 17L-10 6Q-12-6 0-24z'], COCK]],
    chasseur: ['Chasseur', [['#55606b', 'M-23-10h4v16h-4zM19-10h4v16h-4z'], ['*', 'M0-26L5-9L8 2L24-1V13L9 12L6 17H-6L-9 12L-24 13V-1L-8 2L-5-9z'], [B, 'M-19 4h7v4h-7zM12 4h7v4h-7z', 1], COCK]],
    soucoupe: ['Soucoupe', [['*', 'M-25 2a25 13 0 1 0 50 0a25 13 0 1 0-50 0z'], ['#d8fbff', 'M-11-3Q-11-20 0-20T11-3Q0 3-11-3z'], [OR, `${rond(-16, 4, 2.6)}${rond(-6, 9, 2.6)}${rond(6, 9, 2.6)}${rond(16, 4, 2.6)}`, 1]]],
    fusee: ['Fusée', [['#e0394a', 'M-8 4L-20 18L-7 14zM8 4L20 18L7 14z'], ['*', 'M0-27Q11-14 9 15H-9Q-11-14 0-27z'], [B, 'M-9.5 5h19v5h-19z', 1], COCK]],
    manta: ['Raie manta', [['*', 'M0-20Q9-15 14-7Q23 0 26 14Q12 6 5 17H-5Q-12 6-26 14Q-23 0-14-7Q-9-15 0-20z'], ['rgba(255,255,255,.55)', 'M-19 5Q-13-2-8 0Q-14 3-19 5zM19 5Q13-2 8 0Q14 3 19 5z', 1], [N, `${rond(-5, -10, 2)}${rond(5, -10, 2)}`, 1], ['#d8fbff', rond(0, 0, 4.5)]]],
    faucon: ['Faucon', [['*', 'M0-25L6-11L25-4L20 9L9 6L7 17L0 12L-7 17L-9 6L-20 9L-25-4L-6-11z'], ['rgba(20,18,28,.4)', 'M9-6L22-2L19 5zM-9-6L-22-2L-19 5z', 1], [OR, 'M0-25L4-15H-4z'], COCK]],
    requin: ['Requin', [['*', 'M0-26Q12-14 10 1L23 11L9 9L12 18L0 13L-12 18L-9 9L-23 11L-10 1Q-12-14 0-26z'], [B, 'M-7-11L-4-5L-1-10L2-5L5-10L7-6L8-12Q0-17-8-12z'], [N, `${rond(-6, -1, 2)}${rond(6, -1, 2)}`, 1], ['rgba(20,18,28,.45)', 'M0 0L3 12H-3z', 1]]],
    cristal: ['Cristal', [['*', 'M0-27L12-8L21 5L8 17L0 10L-8 17L-21 5L-12-8z'], ['rgba(255,255,255,.55)', 'M0-27L-12-8L0-3zM0-3L-21 5L-8 17z', 1], ['rgba(20,18,28,.28)', 'M0-3L21 5L8 17zM0-3L12-8L21 5z', 1], [null, 'M0-27V10M-12-8L0-3L12-8']]],
    guepe: ['Guêpe', [['rgba(220,245,255,.8)', 'M-6-6Q-27-16-26-2Q-22 8-6 2zM6-6Q27-16 26-2Q22 8 6 2z'], ['*', 'M0-23Q11-14 9 2Q7 14 0 20Q-7 14-9 2Q-11-14 0-23z'], [N, 'M-9.5 0h19l-.8 4.5h-17.4zM-7.5 8.5h15l-2.5 4h-10z', 1], ['#d8fbff', rond(0, -9, 5)]]],
    croissant: ['Croissant de lune', [['*', 'M0-17Q19-14 25 16Q13 2 0 5Q-13 2-25 16Q-19-14 0-17z'], ['rgba(255,255,255,.5)', 'M-4-13Q-15-10-19 2Q-12-7-4-8z', 1], ['#d8fbff', rond(0, -6, 5)]]],
  };
  SK.vaisseau = (c, id, col) => { pieces(c, NEF[has(NEF, id) ? id : 'delta'][1], col, 2.5); };

  /* Marteaux : le manche descend depuis (0, 0), la tête est au-dessus */
  const MANCHE = ['#b5773f', 'M-5-4H5V70Q5 74 0 74T-5 70z'], MART = {
    maillet: ['Maillet', [MANCHE, ['*', 'M-28-30H28Q36-30 36-22V-4Q36 4 28 4H-28Q-36 4-36-4V-22Q-36-30-28-30z']]],
    masse: ['Masse', [MANCHE, ['#9aa3ad', 'M-34-30H34V6H-34z'], ['*', 'M-16-30H16V6H-16z'], ['rgba(255,255,255,.5)', 'M-32-27H-19V-22H-32zM19-27H32V-22H19z', 1]]],
    gonflable: ['Marteau qui couine', [['#ffe14d', 'M-5-4H5V70Q5 74 0 74T-5 70z'], ['#ffe14d', 'M-20-26H20V2H-20z'], [null, 'M-12-26V2M-4-26V2M4-26V2M12-26V2'], ['*', 'M-20-32Q-40-34-40-12T-20 8zM20-32Q40-34 40-12T20 8z']]],
    poele: ['Poêle', [['*', 'M-5 8H5V70Q5 74 0 74T-5 70z'], ['#3a3a44', rond(0, -18, 30)], ['#565662', rond(0, -18, 23), 1], [B, 'M-14-20Q-14-34 2-32T14-14Q8-2-4-6T-14-20z', 1], ['#ffb52e', rond(1, -19, 6), 1]]],
    gant: ['Gant de boxe', [['#8a94a0', 'M-6 4H6V70Q6 74 0 74T-6 70z'], ['*', 'M-20 0Q-34-10-30-30T2-46T32-26Q34-6 18 0z'], ['*', 'M-26-12Q-42-14-38-28T-20-28T-14-14z'], [B, 'M-21-2H20V10H-21z']]],
    sucette: ['Sucette', [[B, 'M-4 8H4V72H-4z'], ['*', rond(0, -18, 29)], [null, 'M0-18Q5-24 9-17T-3-6T-16-20T3-35T21-15T-1 5']]],
    poisson: ['Poisson', [['#8a94a0', 'M-4 2H4V70Q4 74 0 74T-4 70z'], ['*', 'M-22-16L-42-32V2L-22-12Q-8 10 18 2Q38-6 38-15T18-32Q-8-40-22-16z'], ['rgba(255,255,255,.5)', 'M-14-10Q4 4 28-6Q8-6-14-10z', 1], [B, rond(23, -20, 5)], [N, rond(24.5, -20, 2), 1]]],
    tonnerre: ['Marteau du tonnerre', [['#7a4a2b', 'M-5-4H5V70Q5 74 0 74T-5 70z'], ['*', 'M-6 20H6V28H-6zM-6 50H6V58H-6z'], ['#c4ccd6', 'M-38-26L-30-36H30L38-26V0L30 8H-30L-38 0z'], ['*', 'M-30-28H30V0H-30z'], ['#ffe14d', 'M4-32L-12-10H-2L-6 6L12-16H1z']]],
    guitare: ['Guitare', [['#5a331a', 'M-4-4H4V62H-4zM-7 60H7V76H-7z'], ['*', 'M0-44Q20-46 17-28Q15-20 22-14Q30 6 0 8T-22-14Q-15-20-17-28Q-20-46 0-44z'], [N, rond(0, -14, 7), 1], [B, 'M-1.5-14V60H1.5V-14z', 1]]],
    enclume: ['Enclume', [MANCHE, ['#5b626c', 'M-40-32H38Q36-20 18-18V-8H28V4H-22V-8H-12V-18Q-32-18-40-32z'], ['*', 'M-22-8H28V4H-22z']]],
    canard: ['Canard', [['*', 'M-5 2H5V70Q5 74 0 74T-5 70z'], ['#ffd43b', 'M-34-20Q-22-18-12-20Q-14-44 6-44T24-26Q32-20 30-8Q24 6-6 5T-34-20z'], ['#ff8c2e', 'M22-34Q38-34 38-29T23-24z'], [N, rond(11, -32, 3), 1]]],
    livre: ['Gros livre', [['#8a94a0', 'M-4 4H4V70Q4 74 0 74T-4 70z'], [B, 'M-30-32H32V6H-30z'], ['*', 'M-34-36H28V2H-34z'], [OR, 'M-26-28H20V-24H-26zM-26-12H4V-8H-26z', 1]]],
  };
  SK.marteau = (c, id, col) => { pieces(c, MART[has(MART, id) ? id : 'maillet'][1], col, 3); };

  /* ---------- Couleurs ---------- */
  const UNIS = [['rouge', 'Rouge', '#e8283c'], ['bleu', 'Bleu', '#2f6bff'], ['vert', 'Vert', '#1f9e4b'], ['jaune', 'Jaune', '#ffe135'], ['rose', 'Rose', '#ff7ac8'], ['orange', 'Orange', '#ff8a1f'], ['violet', 'Violet', '#8a3ffc'], ['cyan', 'Turquoise', '#27e0d0'], ['blanc', 'Blanc', '#f5f7ff'], ['noir', 'Noir', '#3b3d4d'], ['marron', 'Marron', '#8a5530'], ['citron', 'Citron vert', '#9be82a'], ['bordeaux', 'Bordeaux', '#8b1538'], ['marine', 'Bleu nuit', '#1d3275'], ['sable', 'Sable', '#e0c08a'], ['gris', 'Gris', '#8e97a6']];
  const DEGR = [['feu', 'Feu', '#ff3b1f', '#ffb52e'], ['ocean', 'Océan', '#1b4dff', '#27e0d0'], ['foret', 'Forêt', '#0f7a3c', '#b6f03c'], ['crepuscule', 'Crépuscule', '#7a2bff', '#ff5f9e', '#ffb35c'], ['barbe', 'Barbe à papa', '#ff8ad0', '#8fd3ff'], ['arcenciel', 'Arc-en-ciel', '#ff4040', '#ffa726', '#ffe94d', '#3ddc6e', '#2f9bff', '#a04dff'], ['lave', 'Lave', '#2a1216', '#ff3b1f', '#ffc93d'], ['glace', 'Glace', '#eafcff', '#4fb4ff'], ['galaxie', 'Galaxie', '#241a5e', '#a84dff', '#ff7ae0'], ['poison', 'Poison', '#5a1fa8', '#8dff3c'], ['or', 'Or', '#8a5a08', '#ffd94a', '#fff6c2'], ['corail', 'Serpent corail', '#e8283c', '#1f1b2a', '#ffe135'], ['menthe', 'Menthe chocolat', '#8ff0c4', '#5a3420'], ['pasteque', 'Pastèque', '#ff4d6d', '#ff8fa3', '#f2ffe0', '#1f9e4b']];
  const melange = (a, b, k) => { const n = (h) => parseInt(h.slice(1), 16), A = n(a), Z = n(b), m = (s) => Math.round(((A >> s) & 255) + (((Z >> s) & 255) - ((A >> s) & 255)) * k); return `rgb(${m(16)},${m(8)},${m(0)})`; };
  /** Couleur au rang k (0 la tête, 1 la queue) d'un dégradé. */
  SK.teinte = (l, k) => { const p = U.clamp(k, 0, 1) * (l.length - 1), i = Math.min(l.length - 2, Math.floor(p)); return melange(l[i], l[i + 1], p - i); };
  const RUB = {}; for (const [id, , ...l] of DEGR) RUB[id] = l; SK.degrade = (id) => (has(RUB, id) ? RUB[id] : null);

  /* ---------- Séries ---------- */
  /** l : { id : nom } ; dessin(c, id, couleur) dans un carré de 120 centré en (0, 0). Les images du salon sont ces dessins mêmes. */
  function serie(k, l, mots, dessin, o) {
    const vues = {}, base = k + '-', nu = (id) => (typeof id === 'string' && id.startsWith(base) && has(l, id.slice(base.length)) ? id.slice(base.length) : null), prem = Object.keys(l)[0];
    const S = SK.series[k] = Object.assign({
      PERSOS: Object.keys(l).map((id) => ({ id: base + id, nom: l[id] })), mots, valide: (id) => (nu(id) ? id : null), nomPerso: (id) => l[nu(id) || prem], court: (id) => nu(id) || prem,
      img(id, col) { const n = nu(id) || prem, cle = n + (col = /^#[0-9a-f]{6}$/i.test(col) ? col : '#3aa0ff'); if (!vues[cle]) { const cv = document.createElement('canvas'); cv.width = cv.height = 120; const c = cv.getContext('2d'); c.translate(60, 60); dessin(c, n, col); vues[cle] = cv.toDataURL(); } return vues[cle]; },
    }, o); return S;
  }
  const noms = (o, sauf) => { const r = {}; for (const id in o) if (id !== sauf) r[id] = o[id][0]; return r; }, dit = (a, b, de, note) => ({ bouton: a, titre: b, de, note });
  const CORPS = 'Le corps garde ta couleur, ou celle de ton équipe.', couls = {}; for (const [id, n, h] of UNIS) couls[id] = { n, h };
  const tete = (c, col, y, r) => { c.fillStyle = col; c.strokeStyle = N; c.lineWidth = 3; U.circ(c, 0, y, r); c.fill(); c.stroke(); for (const s of [-1, 1]) { c.fillStyle = B; U.circ(c, s * r * 0.34, y + r * 0.1, r * 0.2); c.fill(); c.fillStyle = N; U.circ(c, s * r * 0.34 + 1, y + r * 0.12, r * 0.1); c.fill(); } };
  serie('chapeau', noms(CHAP), dit('Changer de chapeau', 'Ton chapeau', 'Chapeau de', `${CORPS} Ce chapeau te suit dans tous les jeux à chapeaux.`), (c, id, col) => { tete(c, col, 23, 29); SK.chapeau(c, id, 0, 23, 29, col); }, { multi: (id) => id === 'chapeau-rien' });
  serie('fantomes', Object.assign({ classique: 'Classique' }, noms(GM.Fantomes.SKINS)), dit('Changer de fantôme', 'Ton fantôme', 'Fantôme de', 'Le fantôme classique prend ta couleur. Pac-man a son propre skin, imposé.'), (c, id, col) => { c.translate(0, 9); c.scale(2.9, 2.9); GM.Fantomes.dessiner(c, id, col, 3); }, { multi: (id) => id === 'fantomes-classique', bots: 'fantomes-classique' });
  const M = noms(MOTIF), uni = (k) => ({ multi: (id) => id === k + '-uni' });
  serie('chars', M, dit('Changer de char', 'Ton char', 'Char de', CORPS), (c, id, col) => { c.rotate(-0.35); c.scale(2.45, 2.45); c.translate(-3, 0); SK.char(c, id, col); }, uni('chars'));
  serie('karts', M, dit('Changer de kart', 'Ton kart', 'Kart de', 'Le kart garde ta couleur.'), (c, id, col) => { c.rotate(-0.35); c.scale(2.05, 2.05); SK.kart(c, id, col); }, uni('karts'));
  serie('toupies', M, dit('Changer de toupie', 'Ta toupie', 'Toupie de', 'La toupie garde ta couleur.'), (c, id, col) => { SK.toupie(c, id, col, 52); c.fillStyle = '#f7e7c6'; U.circ(c, 0, 0, 15); c.fill(); }, uni('toupies'));
  serie('palets', M, dit('Changer de poignée', 'Ta poignée', 'Poignée de', 'Le bord et le fond ont la couleur de ton équipe.'), (c, id, col) => SK.palet(c, id, col, 54), uni('palets'));
  serie('raquettes', M, dit('Changer de raquette', 'Ta raquette', 'Raquette de', 'Le fond a la couleur de ton équipe.'), (c, id, col) => { c.rotate(0.35); c.scale(1.5, 1.5); SK.raquette(c, id, col, 72); }, uni('raquettes'));
  serie('maillots', M, dit('Changer de maillot', 'Ton maillot', 'Maillot de', 'Le fond a la couleur de ton équipe.'), (c, id, col) => { SK.balle(c, id, col, 50); c.strokeStyle = N; c.lineWidth = 4; U.circ(c, 0, 0, 50); c.stroke(); }, uni('maillots'));
  serie('boules', M, dit('Changer de boule', 'Ta boule', 'Boule de', 'La boule garde ta couleur.'), (c, id, col) => { SK.balle(c, id, col, 50); c.strokeStyle = N; c.lineWidth = 3; U.circ(c, 0, 0, 50); c.stroke(); }, uni('boules'));
  serie('couteaux', M, dit('Changer de couteau', 'Ton couteau', 'Couteau de', 'Le manche garde ta couleur.'), (c, id, col) => { c.rotate(0.6); c.translate(0, -57); SK.couteau(c, id, col); }, uni('couteaux'));
  serie('nefs', noms(NEF), dit('Changer de vaisseau', 'Ton vaisseau', 'Vaisseau de', 'Le vaisseau garde ta couleur, ou celle de ton équipe.'), (c, id, col) => { c.translate(0, 8); c.scale(2.05, 2.05); SK.vaisseau(c, id, col); });
  serie('marteaux', noms(MART), dit('Changer de marteau', 'Ton marteau', 'Marteau de', 'Il garde ta couleur, ou celle de ton équipe.'), (c, id, col) => { c.rotate(0.3); c.translate(0, -13); c.scale(0.86, 0.86); SK.marteau(c, id, col); });
  const lu = {}; for (const id in couls) lu[id] = couls[id].n; const C1 = (id) => (couls[id] ? couls[id].h : RUB[id] ? RUB[id][0] : null);
  serie('bocaux', lu, dit('Changer de couleur', 'Ta couleur', 'Couleur de', 'Une couleur différente par joueur.'), (c, id) => { c.scale(1.7, 1.7); const k = C1(id); c.strokeStyle = '#0a2a35'; c.lineWidth = 2.5; c.fillStyle = '#bdeaf2'; U.circ(c, 0, -3, 28); c.fill(); c.stroke(); c.fillStyle = k; c.beginPath(); c.moveTo(-8, -3); c.lineTo(-22, -14); c.lineTo(-22, 8); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.ellipse(4, -3, 17, 11.5, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = B; U.circ(c, 11, -6, 5); c.fill(); c.fillStyle = '#0a2a35'; U.circ(c, 12.5, -6, 2.3); c.fill(); c.fillStyle = '#d9a441'; U.rr(c, -20, 20, 40, 10, 3); c.fill(); c.stroke(); }, { couleur: (id) => C1(SK.series.bocaux.court(id)) });
  const ls = Object.assign({}, lu); for (const [id, n] of DEGR) ls[id] = n;
  serie('serpents', ls, dit('Changer de couleurs', 'Tes couleurs', 'Couleurs de', '16 couleurs unies et 14 dégradés, un seul joueur par couleur.'), (c, id) => { const l = RUB[id] || [C1(id), C1(id)], p = (k) => [-44 + k * 88, Math.sin(k * 7.4) * 26]; c.lineCap = 'round'; for (const [w, f] of [[30, () => 'rgba(31,27,42,.9)'], [24, (k) => SK.teinte(l, 1 - k)]]) for (let i = 0; i < 40; i++) { const a = p(i / 40), b = p((i + 1) / 40); c.strokeStyle = f(i / 40); c.lineWidth = w; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); } const [x, y] = p(1); for (const s of [-6, 6]) { c.fillStyle = B; U.circ(c, x + 3, y + s, 5); c.fill(); c.fillStyle = N; U.circ(c, x + 4.5, y + s, 2.4); c.fill(); } }, { couleur: (id) => C1(SK.series.serpents.court(id)) });
  const lg = {}; for (const id of ['blanc', 'rouge', 'bleu', 'vert', 'jaune', 'rose', 'orange', 'violet', 'cyan', 'noir']) lg[id] = `Balle ${{ blanc: 'blanche', vert: 'verte', violet: 'violette', cyan: 'turquoise', noir: 'noire', bleu: 'bleue' }[id] || couls[id].n.toLowerCase()}`; Object.assign(lg, noms(CHAP, 'rien'));
  serie('golf', lg, dit('Changer de balle', 'Ta balle', 'Balle de', 'Les 10 premières changent la couleur de la balle. Avec un chapeau, la balle garde ta couleur du salon.'), (c, id, col) => { const y = couls[id] ? 0 : 23, r = couls[id] ? 44 : 29; c.fillStyle = C1(id) || col; U.circ(c, 0, y, r); c.fill(); c.strokeStyle = N; c.lineWidth = 3; c.stroke(); c.fillStyle = 'rgba(0,0,0,.14)'; grille(r * 1.3, r * 1.3, r * 0.36, (x, z) => { if (Math.hypot(x, z) < r * 0.85) { U.circ(c, x, y + z, r * 0.075); c.fill(); } }); SK.chapeau(c, id, 0, y, r, col); }, { couleur: (id) => C1(SK.series.golf.court(id)) });
  /** Skin du joueur p dans la série k, sans son préfixe. */
  SK.de = (k, p) => SK.series[k].court(p && p.perso);
})();
