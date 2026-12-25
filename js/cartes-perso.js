/* Cartes personnalisées : format du fichier, nettoyage, liste de ce qui manque et conversion pour chaque jeu. Aucun accès à la page ici.
   Fichier : { multijeux: 'carte', v: 1, jeu, nom, opt: { … }, pages: [{ o: [objets], g: 'grille', h: [relief], par }] } */
(function () {
  'use strict';
  const GM = (window.GM = window.GM || {}), U = GM.U, EQ = ['Rouge', 'Bleu', 'Vert', 'Jaune'];
  // g : p = point, r = rectangle, c = contour libre. champs : [clé, nom, min, max, pas, défaut, unité] ou [clé, nom, [[valeur, nom]…], défaut]
  const VIT = ['v', 'Vitesse', 0.2, 3, 0.1, 1.2, ''], NEQ = { k: 'eq', l: 'Équipes', vals: [[2, '2'], [3, '3'], [4, '4']], def: 2 }, PLACES = (def) => ({ k: 'places', l: 'Joueurs max.', vals: [2, 3, 4, 5, 6, 7, 8].map((n) => [n, String(n)]), def });
  const COUL = ['c', 'Couleur', [[0, 'Rouge'], [1, 'Bleu'], [2, 'Jaune'], [3, 'Vert'], [4, 'Orange'], [5, 'Blanc'], [6, 'Gris'], [7, 'Crème']], 0];
  const M = (nom, long, large, def, autre) => Object.assign({ nom, g: 'r', gr: 'Meubles', long, large, def, max: 60 }, autre);
  const SCH = {
    golf: {
      dim: () => [1000, 600], pas: 1, pages: 9, page: 'Trou', nomPage: 'trou', max: 90, opts: [],
      types: {
        depart: { nom: 'Départ', g: 'p', un: 1, marge: 25 }, trou: { nom: 'Trou', g: 'p', un: 1, marge: 25 }, mur: { nom: 'Mur', g: 'r', min: [12, 12], def: [26, 160], max: 50 },
        etang: { nom: 'Étang', g: 'c', max: 12 }, sable: { nom: 'Sable', g: 'c', max: 12 },
        moulin: { nom: 'Moulin', g: 'p', max: 10, champs: [['n', 'Ailes', 2, 6, 1, 4, ''], ['r', 'Longueur', 50, 220, 5, 105, ''], ['v', 'Vitesse', -2, 2, 0.1, 0.8, '']] },
        balancier: { nom: 'Balancier', g: 'p', max: 8, champs: [['r', 'Longueur', 80, 400, 10, 260, ''], ['v', 'Vitesse', 0.3, 3, 0.1, 1.5, ''], ['a', 'Amplitude', 0.2, 1.2, 0.05, 0.5, '']] },
        mobile: { nom: 'Mur mobile', g: 'r', min: [12, 12], def: [26, 120], max: 12, traj: 1, champs: [VIT] }, ascenseur: { nom: 'Ascenseur', g: 'r', min: [50, 50], def: [120, 120], max: 6, traj: 1, champs: [['v', 'Vitesse', 0.2, 2, 0.1, 0.9, '']] },
        tapis: { nom: 'Tapis roulant', g: 'r', min: [50, 50], def: [110, 260], max: 8, champs: [['s', 'Sens', [[0, 'Vers la droite'], [1, 'Vers le bas'], [2, 'Vers la gauche'], [3, 'Vers le haut']], 1], ['v', 'Vitesse', 40, 260, 10, 130, '']] },
      },
    },
    karts: {
      dim: () => [2400, 1700], pas: 1, pages: 1, max: 40, opts: [],
      types: { circuit: { nom: 'Tracé du circuit', g: 'c', un: 1, ptMax: 90, marge: 115 }, ligne: { nom: 'Ligne d’arrivée', g: 'p', un: 1, champs: [['s', 'Sens de la course', [[1, 'Normal'], [-1, 'Inversé']], 1]] }, boite: { nom: 'Boîte à objets', g: 'p', max: 24 } },
    },
    riposte: {
      dim: (o) => ({ petite: [40, 40], moyenne: [60, 60], longue: [86, 42] }[o.taille]), pas: 0.25, pages: 1, max: 170,
      opts: [{ k: 'mode', l: 'Carte pour', vals: [['ffa', 'Chacun pour soi'], ['teams', 'Équipe contre équipe'], ['zonet', 'Contrôle la zone en équipe'], ['zone', 'Contrôle la zone solo'], ['ctf', 'Capture the flag']], def: 'ffa' }, Object.assign({}, NEQ, { si: (o) => o.mode === 'teams' || o.mode === 'zonet' }), Object.assign(PLACES(8), { si: (o) => o.mode === 'ffa' || o.mode === 'zone' }), { k: 'taille', l: 'Taille', vals: [['petite', 'Petite'], ['moyenne', 'Moyenne'], ['longue', 'Tout en longueur']], def: 'petite' }, { k: 'theme', l: 'Décor', vals: [['ville', 'Ville'], ['herbe', 'Prairie'], ['desert', 'Désert'], ['soir', 'Coucher de soleil']], def: 'ville' }],
      types: {
        dep: { nom: 'Départ', g: 'p', dep: 1, max: 32, marge: 1.2 }, drapeau: { nom: 'Drapeau', g: 'p', eq: 1, max: 2, marge: 1.5, si: (o) => o.mode === 'ctf' }, zone: { nom: 'Zone à contrôler', g: 'p', un: 1, marge: 3, champs: [['r', 'Rayon', 2.5, 9, 0.5, 5, ' m']], si: (o) => o.mode === 'zone' || o.mode === 'zonet' },
        mur: { nom: 'Mur', g: 'r', min: [0.5, 0.5], def: [6, 0.5], champs: [['h', 'Hauteur', 0.5, 9, 0.25, 3, ' m'], ['z', 'Au-dessus du sol', 0, 6, 0.25, 0, ' m'], COUL] }, conteneur: { nom: 'Conteneur', g: 'r', min: [2, 2], def: [6, 2.5], champs: [['z', 'Au-dessus du sol', 0, 5.2, 0.1, 0, ' m'], COUL] },
        maison: { nom: 'Maison', g: 'r', min: [3, 3], def: [7, 6], champs: [['h', 'Hauteur', 3, 9, 0.5, 5, ' m'], COUL] }, plateforme: { nom: 'Plateforme', g: 'r', min: [1.5, 1.5], def: [6, 6], champs: [['z', 'Hauteur', 0.5, 7, 0.1, 2.6, ' m']] },
        rampe: { nom: 'Rampe', g: 'r', min: [1.5, 1.5], def: [5, 2.5], champs: [['h', 'Hauteur', 0.5, 7, 0.1, 2.6, ' m'], ['d', 'Monte vers', [[0, 'La droite'], [1, 'Le bas'], [2, 'La gauche'], [3, 'Le haut']], 0]] },
        caisse: { nom: 'Caisse', g: 'p', champs: [['s', 'Taille', 0.75, 2, 0.05, 1.2, ' m'], ['z', 'Au-dessus du sol', 0, 6, 0.1, 0, ' m']] }, arbre: { nom: 'Arbre', g: 'p', max: 50, champs: [['r', 'Feuillage', 1, 3.5, 0.1, 1.8, ' m']] }, lampe: { nom: 'Lampadaire', g: 'p', max: 24 },
      },
    },
    chars: {
      dim: () => [27, 17], pas: 1, pages: 1, max: 40, cases: { '#': 'Mur', '.': 'Sol' }, vide: '.', bord: '#',
      opts: [{ k: 'mode', l: 'Carte pour', vals: [['ffa', 'Chacun pour soi'], ['teams', 'Équipe contre équipe']], def: 'ffa' }, Object.assign({}, NEQ, { si: (o) => o.mode === 'teams' }), Object.assign(PLACES(8), { si: (o) => o.mode === 'ffa' })],
      types: { dep: { nom: 'Départ', g: 'p', dep: 1, max: 32 } },
    },
    souris: {
      dim: (o) => ({ petite: [15, 13], moyenne: [21, 15], grande: [29, 19] }[o.taille]), pas: 1, pages: 1, max: 20, cases: { '#': 'Mur', '.': 'Couloir avec miette', _: 'Couloir vide' }, vide: '.', bord: '#',
      opts: [{ k: 'taille', l: 'Taille', vals: [['petite', 'Petite'], ['moyenne', 'Moyenne'], ['grande', 'Grande']], def: 'moyenne' }],
      types: { souris: { nom: 'Départ de Pac-man', g: 'p', un: 1 }, panier: { nom: 'Maison des fantômes', g: 'p', un: 1, bx: 3, by: 2 }, piment: { nom: 'Gomme', g: 'p', max: 12 } },
    },
    cache: {
      dim: (o) => ({ petite: [20, 13], moyenne: [26, 17], grande: [30, 18] }[o.taille]), pas: 0.1, pages: 1, max: 200,
      opts: [{ k: 'theme', l: 'Décor et tenues', vals: [['bibliotheque', 'Bibliothèque'], ['restaurant', 'Restaurant'], ['ecole', 'École'], ['entrepot', 'Entrepôt'], ['supermarche', 'Supermarché'], ['musee', 'Musée'], ['hantee', 'Maison hantée']], def: 'bibliotheque' }, { k: 'taille', l: 'Taille', vals: [['petite', 'Petite'], ['moyenne', 'Moyenne'], ['grande', 'Grande']], def: 'moyenne' }],
      // meubles : bornes de la longueur, bornes de la profondeur, taille proposée
      types: {
        dep: { nom: 'Départ des joueurs', g: 'p', un: 1, marge: 1.2 },
        mur: M('Cloison', [1, 12], [0.3, 0.3], [5, 0.3], { max: 40 }), etagere: M('Étagère', [2, 10], [0.7, 1], [5.4, 1]), rack: M('Rayonnage', [3, 9], [1.1, 1.1], [6, 1.1]), grandetable: M('Grande table', [2, 6], [1, 1.6], [3.2, 1.4]), comptoir: M('Comptoir', [2, 7], [0.9, 0.9], [5, 0.9]), fourneau: M('Fourneau', [2, 5], [0.9, 0.9], [4, 0.9]), frigo: M('Vitrine réfrigérée', [3, 11], [0.9, 0.9], [6, 0.9]), caissier: M('Caisse de magasin', [3, 4.4], [0.9, 0.9], [3.6, 0.9]), etal: M('Étal de fruits', [2.4, 4.4], [1.5, 1.5], [3.4, 1.5]),
        vitrine: M('Vitrine', [1.5, 1.5], [1, 1], [1.5, 1]), dino: M('Squelette de dinosaure', [6.8, 6.8], [2.4, 2.4], [6.8, 2.4], { max: 2 }), banc: M('Banc', [1.8, 3.4], [0.7, 0.7], [2.6, 0.7]), cercueil: M('Cercueil', [2.3, 2.3], [1, 1], [2.3, 1]), cheminee: M('Cheminée', [3, 4.2], [1, 1], [3.6, 1], { max: 4 }), tableau: M('Tableau noir', [3, 8], [0.2, 0.2], [5, 0.2], { max: 4 }), tapis: M('Tapis', [2, 10], [2, 7], [7, 5], { max: 6 }),
      },
    },
    petards: {
      dim: (o) => ({ petite: [15, 11], grande: [19, 13] }[o.taille]), pas: 1, pages: 1, max: 12, cases: { '#': 'Mur', '?': 'Tonneau au hasard', T: 'Tonneau', '.': 'Sol toujours vide' }, vide: '?', bord: '#',
      opts: [{ k: 'taille', l: 'Taille', vals: [['petite', 'Petite'], ['grande', 'Grande']], def: 'petite' }, PLACES(4)], types: { dep: { nom: 'Départ', g: 'p', dep: 1, max: 8 } },
    },
    patates: { dim: () => [1600, 820], pas: 1, pages: 1, max: 8, relief: { n: 201, pas: 8, min: 230, max: 760, def: 560 }, opts: [PLACES(4)], types: { dep: { nom: 'Départ', g: 'p', dep: 1, max: 8, marge: 30 } } },
  };
  // objets copiables de Cache-Objets
  if (GM.CC) ajouterObjets();
  function ajouterObjets() { GM.CC.NOMS.forEach((nom, i) => { SCH.cache.types['o' + i] = { nom, g: 'p', gr: 'Objets à copier', obj: i, max: 60, marge: 0.4, champs: [['a', 'Orientation', 0, 345, 15, 0, '°']] }; }); }

  /* ================= Géométrie ================= */
  const dansPoly = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) r = !r; } return r; };
  const dSeg = (a, b, x, y) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = U.clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y); };
  const distPoly = (P, x, y) => { let d = 1e9; for (let i = 0; i < P.length; i++) d = Math.min(d, dSeg(P[i], P[(i + 1) % P.length], x, y)); return d; };
  const boite = (P) => { const x = P.map((p) => p[0]), y = P.map((p) => p[1]), a = Math.min(...x), b = Math.min(...y); return [a, b, Math.max(...x) - a, Math.max(...y) - b]; };
  const aire = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
  /** Contour rééchantillonné à intervalles réguliers puis adouci. */
  function contour(P, pas, maxi, tours) {
    const B = P.concat([P[0]]); let L = 0; for (let i = 1; i < B.length; i++) L += Math.hypot(B[i][0] - B[i - 1][0], B[i][1] - B[i - 1][1]);
    const n = U.clamp(Math.round(L / pas), 6, maxi), e = L / n; let l = [], d = 0, k = 0;
    for (let i = 1; i < B.length && l.length < n; i++) { const a = B[i - 1], b = B[i], s = Math.hypot(b[0] - a[0], b[1] - a[1]); while (k * e <= d + s && l.length < n) { const t = s ? (k * e - d) / s : 0; l.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); k++; } d += s; }
    for (let q = 0; q < (tours || 0); q++) l = l.map((p, i) => { const a = l[(i + l.length - 1) % l.length], b = l[(i + 1) % l.length]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; });
    return l;
  }

  /* ================= Nettoyage : rien d'imprévu ne passe, que la carte vienne d'un fichier ou du réseau ================= */
  const propres = new WeakSet(), rond = (v, pas) => Math.round(Math.round(v / pas) * pas * 1000) / 1000, fini = (v) => typeof v === 'number' && isFinite(v);
  const utile = (S, opt, o) => { const T = S.types[o.t]; return !!T && !(T.si && !T.si(opt)) && !(T.dep && equipes(opt) && !(o.e < opt.eq)); };
  const equipes = (opt) => opt.mode === 'teams' || opt.mode === 'zonet' || opt.mode === 'ctf';
  function options(S, v) { const o = {}; v = v && typeof v === 'object' ? v : {}; for (const p of S.opts) o[p.k] = p.vals.some(([x]) => x === v[p.k]) ? v[p.k] : p.def; if (o.mode === 'ctf') o.eq = 2; return o; }
  function objet(S, opt, o) {
    const T = o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(S.types, o.t) ? S.types[o.t] : null; if (!T) return null;
    const [W, H] = S.dim(opt), r = { t: o.t }, m = T.marge || 0;
    if (T.g === 'c') {
      if (!Array.isArray(o.p)) return null; const l = o.p.slice(0, T.ptMax || 90).filter((p) => Array.isArray(p) && fini(p[0]) && fini(p[1])).map((p) => [rond(U.clamp(p[0], m, W - m), S.pas), rond(U.clamp(p[1], m, H - m), S.pas)]); if (l.length < 4) return null; r.p = l; return r;
    }
    if (!fini(o.x) || !fini(o.y)) return null;
    if (T.g === 'r') {
      let l = fini(o.l) ? o.l : T.def[0], h = fini(o.h2) ? o.h2 : T.def[1];
      if (T.long) { if (l >= h) { l = U.clamp(l, ...T.long); h = U.clamp(h, ...T.large); } else { h = U.clamp(h, ...T.long); l = U.clamp(l, ...T.large); } } else { l = Math.max(l, T.min[0]); h = Math.max(h, T.min[1]); }
      l = rond(Math.min(l, W), S.pas); h = rond(Math.min(h, H), S.pas); r.x = rond(U.clamp(o.x, 0, W - l), S.pas); r.y = rond(U.clamp(o.y, 0, H - h), S.pas); r.l = l; r.h2 = h;
      if (T.traj) { r.dx = rond(U.clamp(fini(o.dx) ? o.dx : 0, -r.x, W - l - r.x), S.pas); r.dy = rond(U.clamp(fini(o.dy) ? o.dy : 0, -r.y, H - h - r.y), S.pas); }
    } else if (S.cases) { const bx = T.bx || 1, by = T.by || 1; r.x = U.clamp(Math.round(o.x), bx, W - 1 - bx); r.y = U.clamp(Math.round(o.y), by, H - 1 - by); }
    else { r.x = rond(U.clamp(o.x, m, W - m), S.pas); r.y = rond(U.clamp(o.y, m, H - m), S.pas); }
    if (T.dep || T.eq) r.e = [0, 1, 2, 3].includes(o.e) ? o.e : 0;
    for (const c of T.champs || []) { const v = o[c[0]]; r[c[0]] = Array.isArray(c[2]) ? (c[2].some(([x]) => x === v) ? v : c[3]) : rond(U.clamp(fini(v) ? v : c[5], c[2], c[3]), c[4]); }
    return r;
  }
  function page(S, opt, p) {
    p = p && typeof p === 'object' ? p : {}; const [W, H] = S.dim(opt), q = { o: [] }, nb = {};
    for (const o of (Array.isArray(p.o) ? p.o : []).slice(0, 600)) { const r = objet(S, opt, o); if (!r) continue; const T = S.types[r.t], k = r.t; nb[k] = (nb[k] || 0) + 1; if (nb[k] > (T.un ? 1 : T.max || S.max) || q.o.length >= S.max) continue; q.o.push(r); }
    if (S.cases) { const g = typeof p.g === 'string' && p.g.length === W * H ? p.g : ''; let s = ''; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = g[x + y * W]; s += !x || !y || x === W - 1 || y === H - 1 ? S.bord : c && S.cases[c] ? c : S.vide; } q.g = s; }
    if (S.relief) { const R = S.relief, h = Array.isArray(p.h) && p.h.length === R.n ? p.h : []; q.h = Array.from({ length: R.n }, (_, i) => Math.round(U.clamp(fini(h[i]) ? h[i] : R.def, R.min, R.max))); }
    if (S.pages > 1) q.par = U.clamp(Math.round(fini(p.par) ? p.par : 3), 1, 9);
    return q;
  }
  const nomPropre = (n) => (typeof n === 'string' ? n : '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40);
  /** Carte sûre, ou null si le contenu n'en est pas une. */
  function nettoyer(jeu, c) {
    if (!c || typeof c !== 'object') return null; if (propres.has(c) && c.jeu === jeu) return c;
    const S = SCH[jeu]; if (!S || c.multijeux !== 'carte' || c.jeu !== jeu || !Array.isArray(c.pages) || !c.pages.length) return null;
    const opt = options(S, c.opt), r = { multijeux: 'carte', v: 1, jeu, nom: nomPropre(c.nom) || 'Carte sans nom', opt, pages: c.pages.slice(0, S.pages).map((p) => page(S, opt, p)) }; propres.add(r); return r;
  }
  const neuve = (jeu) => { const S = SCH[jeu]; return { multijeux: 'carte', v: 1, jeu, nom: '', opt: options(S), pages: [page(S, options(S), {})] }; };
  /** Copie prête à enregistrer : sans les objets devenus inutiles (équipes en trop, zone d'un autre mode…). */
  const finale = (c) => { const S = SCH[c.jeu]; return nettoyer(c.jeu, Object.assign({}, c, { multijeux: 'carte', pages: c.pages.map((p) => Object.assign({}, p, { o: p.o.filter((o) => utile(S, c.opt, o)) })) })); };

  /* ================= Ce qui manque ================= */
  const trouve = (p, t) => p.o.find((o) => o.t === t), tous = (p, t) => p.o.filter((o) => o.t === t);
  /** Cases reliées à (x, y) ; bloque(code) : infranchissable. */
  function reliees(g, W, x, y, bloque) { const v = new Set(), q = [x + y * W]; if (bloque(g[q[0]])) return v; v.add(q[0]); while (q.length) { const k = q.pop(); for (const s of [1, -1, W, -W]) if (!v.has(k + s) && g[k + s] !== undefined && !bloque(g[k + s])) { v.add(k + s); q.push(k + s); } } return v; }
  /** Départs demandés par la carte. */
  function departs(S, opt, p, R) {
    const l = tous(p, 'dep').filter((o) => utile(S, opt, o));
    if (equipes(opt)) for (let e = 0; e < opt.eq; e++) R.push({ ok: l.some((o) => o.e === e), t: `Départ de l’équipe ${EQ[e]}` });
    else R.push({ ok: l.length === opt.places, t: l.length > opt.places ? `Départs en trop : ${l.length} pour ${opt.places} joueurs` : `Départs des joueurs (${l.length}/${opt.places})` });
    return l;
  }
  const ETAT = {
    golf(S, opt, p, R) {
      const d = trouve(p, 'depart'), h = trouve(p, 'trou'); R.push({ ok: !!d, t: 'Départ' }, { ok: !!h, t: 'Trou' }); if (!d || !h) return;
      const L = trouGolf(p, ''), X = GM.GOLF, dur = (o, m) => L.w.some((r) => X.pres(r, m, o.x, o.y)), eau = (o, m) => L.e.some((r) => X.pres(r, m, o.x, o.y)), pb = (t, o) => R.push({ ok: false, t, x: o.x, y: o.y });
      if (dur(d, 10)) pb('Le départ touche un mur', d); if (dur(h, 16)) pb('Le trou touche un mur', h); if (eau(d, 10)) pb('Le départ est dans l’eau', d); if (eau(h, 16)) pb('Le trou est dans l’eau', h);
      if (Math.hypot(d.x - h.x, d.y - h.y) < 80) pb('Le départ est trop près du trou', d);
      for (const r of L.r || []) { const m = r[5] ? 14 : X.moyeu(r); if (Math.hypot(h.x - r[0], h.y - r[1]) < m + 26) pb('Le trou est sous un moulin ou un balancier', h); if (Math.hypot(d.x - r[0], d.y - r[1]) < m + 30) pb('Le départ est sous un moulin ou un balancier', d); }
      if (R.every((r) => r.ok)) { const c = X.carte(L)[Math.min(49, Math.floor(d.x / 20)) + Math.min(29, Math.floor(d.y / 20)) * 50]; R.push({ ok: c < 1e4, t: c < 1e4 ? 'Trou accessible depuis le départ' : 'Trou inaccessible : laisse un passage d’au moins 45 entre les murs et l’eau', x: h.x, y: h.y }); }
    },
    karts(S, opt, p, R) {
      const c = trouve(p, 'circuit'), l = trouve(p, 'ligne'), B = tous(p, 'boite'); R.push({ ok: !!c, t: 'Tracé du circuit' }, { ok: !!l, t: 'Ligne d’arrivée' }, { ok: B.length > 0, t: 'Au moins une boîte à objets' }); if (!c) return;
      const T = GM.KT.courbe(c.p), n = T.length, W2 = GM.KT.LARG / 2, pb = (t, q) => R.push({ ok: false, t, x: q[0], y: q[1] }), pres = (o) => Math.min(...T.map((q) => Math.hypot(q[0] - o.x, q[1] - o.y)));
      if (n < 130) return pb('Circuit trop court : agrandis le tracé', T[0]);
      const serre = T.find((q, i) => { let s = 0; for (let k = 0; k < 6; k++) s += U.dang(T[(i + k) % n][2], T[(i + k + 1) % n][2]); return Math.abs(s) > 1.75; }); if (serre) pb('Virage trop serré pour les voitures', serre);
      let col = 0, ou = null; for (let i = 0; i < n; i += 2) for (let j = i + 16; j < n; j += 2) { if (n - (j - i) < 16) continue; const a = T[i], b = T[j]; if (Math.abs(a[0] - b[0]) < 160 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 160 && Math.abs(Math.sin(a[2] - b[2])) < 0.5) { col++; ou = a; } } if (col > 6) pb('Deux morceaux de piste se superposent : écarte-les, ou croise-les bien en travers', ou);
      if (l && pres(l) > W2) pb('La ligne d’arrivée n’est pas sur la piste', [l.x, l.y]); for (const b of B) if (pres(b) > W2 - 12) pb('Une boîte est hors de la piste', [b.x, b.y]);
    },
    riposte(S, opt, p, R) {
      const D = departs(S, opt, p, R), z = trouve(p, 'zone'), pb = (t, o) => R.push({ ok: false, t, x: o.x, y: o.y }); if (S.types.zone.si(opt)) R.push({ ok: !!z, t: 'Zone à contrôler' });
      const F = tous(p, 'drapeau'); if (opt.mode === 'ctf') for (const e of [0, 1]) R.push({ ok: F.some((f) => f.e === e), t: `Drapeau ${EQ[e]}` });
      const m = GM.R3.monde({ opt, pages: [p] }), voir = D.map((o) => [o, 'Un départ']).concat(S.types.zone.si(opt) && z ? [[z, 'La zone']] : [], opt.mode === 'ctf' ? F.map((f) => [f, 'Un drapeau']) : []);
      for (const [o, n] of voir) if (GM.R3.poste(m, o.x, o.y) < 0) pb(`${n} est enfermé${n[0] === 'L' ? 'e' : ''} ou dans un mur : laisse des passages de 2 m`, o);
      if (opt.mode === 'ctf' && F.length === 2 && Math.hypot(F[0].x - F[1].x, F[0].y - F[1].y) < 12) pb('Les deux drapeaux sont trop proches', F[1]);
    },
    chars(S, opt, p, R) {
      const [W] = S.dim(opt), D = departs(S, opt, p, R); if (!D.length) return; const mur = (c) => c === '#', dur = D.filter((o) => mur(p.g[o.x + o.y * W]));
      for (const o of dur) R.push({ ok: false, t: 'Un départ est dans un mur', x: o.x, y: o.y }); if (dur.length) return;
      const A = reliees(p.g, W, D[0].x, D[0].y, mur), f = D.find((o) => !A.has(o.x + o.y * W)); if (f) R.push({ ok: false, t: 'Un départ est enfermé : ouvre un passage', x: f.x, y: f.y }); if (A.size < 25) R.push({ ok: false, t: 'Pas assez de place pour rouler', x: D[0].x, y: D[0].y });
    },
    souris(S, opt, p, R) {
      const [W] = S.dim(opt), s = trouve(p, 'souris'), c = trouve(p, 'panier'), pb = (t, x, y) => R.push({ ok: false, t, x, y }); R.push({ ok: !!s, t: 'Départ de Pac-man' }, { ok: !!c, t: 'Maison des fantômes' }); if (!s || !c) return;
      const q = labyrinthe({ opt, pages: [p] }), mur = (v) => v === 1, g = q.g.flat(); if (mur(g[s.x + s.y * W])) return pb('Pac-man est dans un mur', s.x, s.y); if (Math.abs(s.x - c.x) <= 4 && Math.abs(s.y - c.y) <= 3) pb('Pac-man est trop près de la maison des fantômes', s.x, s.y);
      const A = reliees(g, W, s.x, s.y, mur); if (!A.has(c.x + c.y * W)) return pb('La maison des fantômes est coupée du reste : ouvre un passage', c.x, c.y);
      for (const [l, t] of [[q.piments, 'Une Gomme est inaccessible'], [q.miettes, 'Des miettes sont inaccessibles']]) { const k = l.find((v) => !A.has(v)); if (k !== undefined) pb(t, k % W, Math.floor(k / W)); } R.push({ ok: q.miettes.length >= 15, t: `Au moins 15 miettes (${q.miettes.length})` });
    },
    cache(S, opt, p, R) {
      const d = trouve(p, 'dep'), O = p.o.filter((o) => S.types[o.t].obj !== undefined), n = new Set(O.map((o) => o.t)).size, pb = (t, x, y) => R.push({ ok: false, t, x, y }); R.push({ ok: !!d, t: 'Départ des joueurs' }, { ok: O.length >= 12, t: `Au moins 12 objets à copier (${O.length})` }, { ok: n >= 4, t: `Au moins 4 sortes d’objets (${n})` }); if (!d) return;
      const X = GM.CC, m = X.monter('perso', 1, false, { opt, nom: '', pages: [p] }), serre = m.durs.some(([, a, b, w, h]) => Math.hypot(d.x - U.clamp(d.x, a, a + w), d.y - U.clamp(d.y, b, b + h)) < 1) || m.l.some((o) => !X.PASSE.includes(o[2]) && Math.hypot(d.x - o[0], d.y - o[1]) < 0.9 + X.RAYON[o[2]]); if (serre) return pb('Le départ est trop près d’un meuble ou d’un objet', d.x, d.y);
      const G = X.grille(m, 0.32), D = X.champ(G, d.x, d.y); let ko = null;
      for (const o of m.l) { let ok = false; const i0 = Math.floor(o[0] / X.P), j0 = Math.floor(o[1] / X.P); for (let j = -4; j <= 4 && !ok; j++) for (let i = -4; i <= 4 && !ok; i++) { const a = i0 + i, b = j0 + j; if (a < 0 || b < 0 || a >= G.nx || b >= G.ny || D[a + b * G.nx] < 0) continue; const x = (a + 0.5) * X.P, y = (b + 0.5) * X.P; ok = Math.hypot(x - o[0], y - o[1]) < 1.5 && !X.coupe(m, x, y, o[0], o[1]); } if (!ok) ko = o; if (m.durs.some(([, a, b, w, h]) => o[0] > a && o[0] < a + w && o[1] > b && o[1] < b + h)) { pb('Un objet est dans un meuble', o[0], o[1]); return; } }
      if (ko) pb('Un objet est inaccessible', ko[0], ko[1]);
    },
    petards(S, opt, p, R) {
      const [W] = S.dim(opt), D = departs(S, opt, p, R), mur = (c) => c === '#', pb = (t, o) => R.push({ ok: false, t, x: o.x, y: o.y }); if (!D.length) return;
      const dur = D.find((o) => mur(p.g[o.x + o.y * W])); if (dur) return pb('Un départ est dans un mur', dur); const A = reliees(p.g, W, D[0].x, D[0].y, mur), f = D.find((o) => !A.has(o.x + o.y * W)); if (f) pb('Un départ est enfermé entre les murs', f);
      // il faut pouvoir s'abriter de son premier pétard : un couloir dans chaque sens, ou un tournant tout près
      const abri = (o) => { const L = (x, y) => !mur(p.g[x + y * W]), l = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => L(o.x + a, o.y + b)); return (l.some(([a]) => a) && l.some(([, b]) => b)) || l.some(([a, b]) => { for (let k = 1; k < 4 && L(o.x + a * k, o.y + b * k); k++) if (L(o.x + a * k + b, o.y + b * k + a) || L(o.x + a * k - b, o.y + b * k - a)) return true; return false; }); };
      const coin = D.find((o) => !abri(o)); if (coin) pb('Un départ n’a pas de tournant pour s’abriter', coin);
      const deux = D.find((o, i) => D.some((q, j) => j < i && Math.abs(q.x - o.x) + Math.abs(q.y - o.y) < 3)); if (deux) pb('Deux départs sont trop proches', deux);
    },
    patates(S, opt, p, R) { const D = departs(S, opt, p, R), f = D.find((o, i) => D.some((q, j) => j < i && Math.abs(q.x - o.x) < 70)); if (f) R.push({ ok: false, t: 'Deux départs sont trop proches', x: f.x, y: p.h[Math.round(f.x / 8)] }); },
  };
  /** Liste de contrôle : { ok, t, x, y, page }. */
  function etat(c) { const S = SCH[c.jeu], R = []; c.pages.forEach((p, i) => { const l = [], q = page(S, c.opt, p); ETAT[c.jeu](S, c.opt, q, l); for (const r of l) { r.page = i; if (c.pages.length > 1) r.t = `Trou ${i + 1} : ${r.t[0].toLowerCase()}${r.t.slice(1)}`; R.push(r); } }); return R; }

  /* ================= Conversion vers chaque jeu (gardée en mémoire) ================= */
  const memo = (f) => { const m = new WeakMap(); return (c) => { let v = m.get(c); if (!v) m.set(c, (v = f(c))); return v; }; };
  function trouGolf(p, nom) {
    const L = { n: nom, s0: [120, 300], h: [880, 300], w: [], s: [], e: [], m: [], r: [], a: [], t: [], p: p.par || 3 }, poly = (o) => Object.assign(boite(o.p), { pts: o.p });
    for (const o of p.o) { const r = [o.x, o.y, o.l, o.h2]; ({ depart: () => { L.s0 = [o.x, o.y]; }, trou: () => { L.h = [o.x, o.y]; }, mur: () => L.w.push(r), etang: () => L.e.push(poly(o)), sable: () => L.s.push(poly(o)), moulin: () => L.r.push([o.x, o.y, o.r, o.n, o.v || 0.1]), balancier: () => L.r.push([o.x, o.y, o.r, 1, o.v, o.a]), mobile: () => L.m.push([...r, o.dx, o.dy, o.v]), ascenseur: () => L.a.push([...r, o.dx, o.dy, o.v]), tapis: () => L.t.push([...r, [o.v, 0, -o.v, 0][o.s], [0, o.v, 0, -o.v][o.s]]) }[o.t])(); }
    for (const k of ['r', 'a', 't']) if (!L[k].length) delete L[k]; return L;
  }
  function labyrinthe(c) {
    const p = c.pages[0], [W, H] = SCH.souris.dim(c.opt), s = trouve(p, 'souris'), b = trouve(p, 'panier') || { x: (W - 1) / 2, y: (H - 1) / 2 | 0 }, g = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (p.g[x + y * W] === '#' ? 1 : 0))), dans = (x, y) => Math.abs(x - b.x) <= 2 && Math.abs(y - b.y) <= 1;
    for (let y = -1; y <= 1; y++) for (let x = -2; x <= 2; x++) g[b.y + y][b.x + x] = 0; const piments = tous(p, 'piment').filter((o) => !g[o.y][o.x] && !dans(o.x, o.y)).map((o) => o.x + o.y * W), P = new Set(piments), miettes = [];
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (p.g[x + y * W] === '.' && !dans(x, y) && !P.has(x + y * W)) miettes.push(x + y * W); return { W, H, g, cx: b.x, cy: b.y, home: s ? [s.x, s.y] : [1, 1], piments, miettes };
  }
  function dedale(c) { const p = c.pages[0], [W, H] = SCH.chars.dim(), D = tous(p, 'dep'), g = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (p.g[x + y * W] === '#' ? 1 : 0))), A = D.length ? reliees(p.g, W, D[0].x, D[0].y, (v) => v === '#') : new Set(); return { g, fr: [...A].map((k) => [k % W, Math.floor(k / W)]), dep: (e) => D.filter((o) => e === undefined || o.e === e).map((o) => [o.x, o.y]) }; }
  function maison(c) {
    const p = c.pages[0], [W, H] = SCH.cache.dim(c.opt), s = trouve(p, 'dep') || { x: W / 2, y: H / 2 }, B = GM.CC.CARTES[c.opt.theme](), d = [], l = [];
    for (const o of p.o) { const T = SCH.cache.types[o.t]; if (T.obj !== undefined) l.push([o.x, o.y, T.obj, (o.a * Math.PI) / 180]); else if (T.g === 'r') d.push([o.t, o.x, o.y, o.l, o.h2]); }
    return { nom: c.nom, W, H, s: [s.x, s.y], sol: B.sol, mur: B.mur, carreaux: B.carreaux, theme: c.opt.theme, d, l, plus: [] };
  }

  /* ================= Partie : la carte convient-elle ? ================= */
  const MODES = { ffa: ['ffa', 'course'], teams: ['teams'], zone: ['zone', 'ffa', 'course'], zonet: ['zonet', 'teams'], ctf: ['ctf'] };
  /** Clé du réglage « Carte » en service pour ce mode, et carte personnalisée choisie ou non. */
  const cle = (g, st) => { const p = g.params.find((x) => x.perso && GM.paramOn(x, GM.modeOf(g, st).v)); return p ? p.k : ''; };
  const actif = (g, st) => { const k = cle(g, st); return !!k && st[k] === 'perso'; };
  const convient = (c, mode) => !c.opt.mode || MODES[c.opt.mode].includes(mode);
  /** Raison pour laquelle la partie ne peut pas démarrer avec cette carte, ou ''. n : joueurs et bots. */
  function refus(g, st, n) {
    if (!actif(g, st)) return ''; const c = st.perso; if (!c || typeof c !== 'object') return 'Ouvre le fichier de ta carte personnalisée, ou choisis une autre carte.'; const m = GM.modeOf(g, st), T = GM.teamsOf(g, st), o = c.opt;
    if (!convient(c, m.v)) return `La carte « ${c.nom} » a été faite pour le mode « ${SCH[c.jeu].opts.find((x) => x.k === 'mode').vals.find(([v]) => v === o.mode)[1]} ».`;
    if (T && equipes(o) && T.length > o.eq) return `La carte « ${c.nom} » est prévue pour ${o.eq} équipes au maximum.`;
    if (o.places && !equipes(o) && n > o.places) return `La carte « ${c.nom} » est prévue pour ${o.places} joueurs au maximum, bots compris.`; return '';
  }

  /** Lit le texte d'un fichier. Renvoie { carte } ou { erreur }. */
  function lire(texte, jeu) {
    let d = null; try { d = JSON.parse(texte); } catch (e) { return { erreur: 'Ce fichier n’est pas une carte Kijou.' }; }
    if (!d || d.multijeux !== 'carte' || !Object.prototype.hasOwnProperty.call(SCH, d.jeu)) return { erreur: 'Ce fichier n’est pas une carte Kijou.' }; if (jeu && d.jeu !== jeu) return { erreur: `Cette carte est faite pour ${GM.GAME_BY_ID[d.jeu].nom}.` };
    const c = nettoyer(d.jeu, d); return c ? { carte: c } : { erreur: 'Carte abîmée : impossible de la lire.' };
  }
  const ko = (c) => etat(c).filter((r) => !r.ok);
  GM.Perso = {
    SCH, EQ, jeux: ['golf', 'karts', 'riposte', 'chars', 'souris', 'cache', 'petards', 'patates'], neuve, nettoyer, finale, page, objet, options, utile, equipes, etat, ko, lire, refus, actif, cle, convient, MODES, memoire: {},
    dansPoly, distPoly, contour, boite, aire, dSeg, golf: memo((c) => c.pages.map((p, i) => trouGolf(p, c.pages.length > 1 ? `${c.nom} (${i + 1})` : c.nom))), trouGolf, souris: memo(labyrinthe), chars: memo(dedale), cache: maison,
    /** Départs de Cave à Pétards et de Patates en Guerre, dans l'ordre. */
    departs: (c) => c.pages[0].o.filter((o) => o.t === 'dep').map((o) => [o.x, o.y]),
  };
})();
