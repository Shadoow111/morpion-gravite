/* Éditeur de carte : choix du jeu, outils à gauche, carte au centre, réglages et liste de contrôle à droite.
   Le contenu des cartes et leurs règles sont dans cartes-perso.js ; ici, seulement l'écran. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, $ = (id) => document.getElementById(id), esc = U.esc, TAU = 6.2832, APPLI = /MultiJeuxApp/.test(navigator.userAgent);
  const CE = ['#ff5d5d', '#3aa0ff', '#4cc38a', '#f5c93d'];
  const P = GM.Perso; let E = null, boucle = 0; // E : carte ouverte et état de l'écran

  /* ================= Dessin de chaque carte ================= */
  const trait = (c, l, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); l.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); };
  /** Pion de départ : couleur de l'équipe, ou numéro. */
  function pion(c, x, y, r, col, t) { c.fillStyle = 'rgba(0,0,0,.3)'; U.circ(c, x + r * 0.12, y + r * 0.16, r); c.fill(); c.fillStyle = col; U.circ(c, x, y, r); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = r * 0.16; c.stroke(); c.fillStyle = '#14183a'; c.font = `800 ${r * 1.1}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y + r * 0.06); }
  const pions = (c, o, p, x, y, r) => { const eq = P.equipes(E.c.opt), l = p.o.filter((q) => q.t === 'dep'); pion(c, x, y, r, eq ? CE[o.e] : '#ffd23f', eq ? '★' : String(l.indexOf(o) + 1 || 1)); };
  const LOIN = [-1e5, -1e5];
  const VUE = {
    golf: {
      marge: 40, fond: '#f6e3c5', anime: true, rayon: () => 22,
      carte(c, p, t) { const L = P.trouGolf(p, ''); if (!p.o.some((o) => o.t === 'trou')) L.h = LOIN; GM.GOLF.decor(c, L, t); for (const m of L.m.concat(L.a || [])) if (m[4] || m[5]) { c.setLineDash([8, 7]); c.strokeStyle = 'rgba(20,24,58,.55)'; c.lineWidth = 2.5; U.rr(c, m[0] + m[4], m[1] + m[5], m[2], m[3], 6); c.stroke(); c.setLineDash([]); trait(c, [[m[0] + m[2] / 2, m[1] + m[3] / 2], [m[0] + m[4] + m[2] / 2, m[1] + m[5] + m[3] / 2]], 'rgba(20,24,58,.4)', 2.5); }
        const d = p.o.find((o) => o.t === 'depart'); if (d) { c.fillStyle = '#fff6e2'; U.rr(c, d.x - 24, d.y - 24, 48, 48, 9); c.fill(); c.fillStyle = 'rgba(30,50,20,.35)'; U.circ(c, d.x + 3, d.y + 4, 11); c.fill(); c.fillStyle = '#fff'; U.circ(c, d.x, d.y, 11); c.fill(); c.strokeStyle = '#e4572e'; c.lineWidth = 3; c.stroke(); } if (L.h !== LOIN) GM.GOLF.drapeau(c, L, t); },
    },
    karts: {
      marge: 40, fond: '#8a5f37', rayon: (o) => (o.t === 'ligne' ? 70 : 34),
      carte(c, p) {
        GM.KT.sol(c, 0, 0, 2400, 1700); const Z = p.o.some((o) => o.t === 'circuit') ? GM.KT.depuis(p) : null, l = p.o.find((o) => o.t === 'ligne');
        if (Z) { GM.KT.piste(c, Z.T, !l); c.fillStyle = 'rgba(255,255,255,.8)'; if (l) for (let i = 10; i < Z.T.length - 4; i += 16) { const q = Z.T[i]; c.save(); c.translate(q[0], q[1]); c.rotate(q[2]); c.beginPath(); c.moveTo(20, 0); c.lineTo(-10, -17); c.lineTo(-10, 17); c.fill(); c.restore(); } }
        else if (l) GM.KT.damier(c, [l.x, l.y, 0]); if (l) pion(c, l.x, l.y, 24, '#ffd23f', '⚑');
        for (const b of p.o) if (b.t === 'boite') { c.save(); c.translate(b.x, b.y); c.fillStyle = '#ffd23f'; c.strokeStyle = '#7a4b00'; c.lineWidth = 4; U.rr(c, -20, -20, 40, 40, 8); c.fill(); c.stroke(); c.fillStyle = '#7a4b00'; c.font = '800 30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 2); c.restore(); }
      },
    },
    riposte: {
      marge: 1.5, fond: '#22304a', rayon: (o) => ({ caisse: Math.max(0.7, o.s / 2), arbre: 1, zone: 1.6, dep: 1, drapeau: 1.1 }[o.t] || 0.7), carte: arene,
    },
    chars: { marge: 0.4, fond: '#2b2a25', cases: true, rayon: () => 0.5, carte(c, p, t, W, H) { c.fillStyle = '#d9cfae'; c.fillRect(0, 0, W, H); damier(c, W, H, 'rgba(120,95,50,.18)'); murs(c, p, W, H, (x, y) => { c.fillStyle = '#6f7d4e'; c.fillRect(x, y, 1.02, 1.02); c.fillStyle = '#879764'; c.fillRect(x, y, 1.02, 0.8); }); pose(c, p, (o) => pions(c, o, p, o.x + 0.5, o.y + 0.5, 0.42)); } },
    souris: {
      marge: 0.4, fond: '#05030a', cases: true, rayon: () => 0.5,
      carte(c, p, t, W, H) {
        c.fillStyle = '#0d0718'; c.fillRect(0, 0, W, H); damier(c, W, H, 'rgba(255,255,255,.06)'); const b = p.o.find((o) => o.t === 'panier'), dans = (x, y) => b && Math.abs(x - b.x) < 3 && Math.abs(y - b.y) < 2, pi = new Set(p.o.filter((o) => o.t !== 'panier').map((o) => o.x + o.y * W));
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = p.g[x + y * W]; if (dans(x, y)) continue; if (v === '#') { c.fillStyle = '#3a1466'; c.fillRect(x, y, 1.02, 1.02); c.fillStyle = '#d63cff'; for (const [a, d, X, Y, l, h] of [[0, -1, 0, 0, 1, 0.09], [0, 1, 0, 0.91, 1, 0.09], [-1, 0, 0, 0, 0.09, 1], [1, 0, 0.91, 0, 0.09, 1]]) { const q = x + a, r = y + d; if (q >= 0 && r >= 0 && q < W && r < H && (p.g[q + r * W] !== '#' || dans(q, r))) c.fillRect(x + X, y + Y, l, h); } } else if (v === '.' && !pi.has(x + y * W)) { c.fillStyle = '#ffd23f'; c.fillRect(x + 0.42, y + 0.42, 0.16, 0.16); } }
        for (const o of p.o) { const x = o.x + 0.5, y = o.y + 0.5; if (o.t === 'panier') { c.strokeStyle = '#3dffb0'; c.lineWidth = 0.09; c.strokeRect(o.x - 2, o.y - 1, 5, 3); c.fillStyle = 'rgba(61,255,176,.14)'; c.fillRect(o.x - 2, o.y - 1, 5, 3); c.fillStyle = '#fff'; c.font = '0.9px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🐱', x - 1.3, y); c.fillText('🐱', x, y); c.fillText('🐱', x + 1.3, y); } else if (o.t === 'souris') { c.fillStyle = '#fff'; c.font = '0.85px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🐭', x, y + 0.04); } else { const z = 0.13; c.fillStyle = '#ff3d6e'; for (const [i, j] of [[0, -2], [0, -1], [1, -1], [0, 0], [1, 0], [-1, 1], [0, 1], [-2, 2], [-1, 2]]) c.fillRect(x + i * z, y + j * z, z + 0.01, z + 0.01); c.fillStyle = '#3dffb0'; c.fillRect(x, y - 3 * z, z, z); } }
      },
    },
    petards: {
      marge: 0.4, fond: '#2a2026', cases: true, rayon: () => 0.5,
      carte(c, p, t, W, H) {
        c.fillStyle = '#7a6250'; c.fillRect(0, 0, W, H); damier(c, W, H, 'rgba(0,0,0,.18)');
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = p.g[x + y * W]; if (v === '#') { c.fillStyle = '#4a4450'; c.fillRect(x, y, 1.02, 1.02); c.fillStyle = '#625b6b'; c.fillRect(x + 0.06, y + 0.06, 0.88, 0.62); } else if (v === 'T' || v === '?') { c.globalAlpha = v === 'T' ? 1 : 0.32; c.fillStyle = '#a5632d'; U.rr(c, x + 0.14, y + 0.08, 0.72, 0.84, 0.22); c.fill(); c.fillStyle = '#3f3a45'; c.fillRect(x + 0.14, y + 0.26, 0.72, 0.08); c.fillRect(x + 0.14, y + 0.66, 0.72, 0.08); c.globalAlpha = 1; if (v === '?') { c.fillStyle = 'rgba(255,235,200,.75)'; c.font = '800 0.42px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x + 0.5, y + 0.52); } } }
        pose(c, p, (o) => pions(c, o, p, o.x + 0.5, o.y + 0.5, 0.42));
      },
    },
    patates: {
      marge: 20, fond: '#26183e', rayon: () => 40,
      carte(c, p, t, W, H) {
        const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3d2c5e'); g.addColorStop(0.6, '#c8553d'); g.addColorStop(1, '#f4a259'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#ffe3a3'; U.circ(c, 1220, 220, 70); c.fill();
        c.fillStyle = '#5a3825'; c.beginPath(); c.moveTo(0, H); p.h.forEach((h, i) => c.lineTo(i * 8, h)); c.lineTo(W, H); c.fill(); c.strokeStyle = '#6a994e'; c.lineWidth = 16; c.lineJoin = 'round'; c.beginPath(); p.h.forEach((h, i) => (i ? c.lineTo(i * 8, h + 6) : c.moveTo(0, h + 6))); c.stroke();
        for (const o of p.o) { const y = p.h[Math.round(o.x / 8)]; c.fillStyle = '#d9a066'; c.strokeStyle = '#2b1b17'; c.lineWidth = 4; c.beginPath(); c.ellipse(o.x, y - 22, 22, 26, 0, 0, 7); c.fill(); c.stroke(); pions(c, o, p, o.x, y - 74, 20); }
      },
    },
    cache: { marge: 1, fond: '#2a1a14', rayon: (o) => (o.t === 'dep' ? 0.9 : Math.max(0.42, GM.CC.RAYON[P.SCH.cache.types[o.t].obj] || 0.4)), carte: piece },
  };
  function damier(c, W, H, col) { c.fillStyle = col; for (let y = 0; y < H; y++) for (let x = y % 2; x < W; x += 2) c.fillRect(x, y, 1, 1); }
  const murs = (c, p, W, H, f) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (p.g[x + y * W] === '#') f(x, y); }, pose = (c, p, f) => { for (const o of p.o) if (P.utile(E.S, E.c.opt, o)) f(o); };
  /** Arène de Riposte vue de dessus : plus c'est haut, plus l'ombre est longue. */
  function arene(c, p, t, W, H) {
    const F = { ville: '#c7c2b8', herbe: '#75b35c', desert: '#e6c785', soir: '#a08e94' }[E.c.opt.theme], T = ['#db5445', '#3a7abf', '#f2bd47', '#4d9e73', '#ed8540', '#edede8', '#9ea6b3', '#f2e0bd']; c.fillStyle = F; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(20,24,58,.1)'; c.lineWidth = 0.03; for (let x = 0; x <= W; x += 2) trait(c, [[x, 0], [x, H]], 'rgba(20,24,58,.12)', x % 10 ? 0.03 : 0.08); for (let y = 0; y <= H; y += 2) trait(c, [[0, y], [W, y]], 'rgba(20,24,58,.12)', y % 10 ? 0.03 : 0.08);
    c.fillStyle = 'rgba(20,24,58,.45)'; for (const r of [[0, 0, W, 0.5], [0, H - 0.5, W, 0.5], [0, 0, 0.5, H], [W - 0.5, 0, 0.5, H]]) c.fillRect(...r); c.textAlign = 'center'; c.textBaseline = 'middle';
    const z0 = (o) => (o.t === 'plateforme' ? o.z - 0.3 : o.z || 0), z1 = (o) => ({ mur: o.z + o.h, conteneur: o.z + 2.6, maison: o.h, plateforme: o.z, rampe: o.h, caisse: o.z + o.s, arbre: 4, lampe: 4 }[o.t] || 0), l = p.o.filter((o) => P.utile(E.S, E.c.opt, o)).sort((a, b) => z1(a) - z1(b)), txt = (s, x, y, q) => { c.font = `700 ${q}px sans-serif`; c.lineWidth = q * 0.22; c.strokeStyle = 'rgba(20,24,58,.75)'; c.strokeText(s, x, y); c.fillStyle = '#fff'; c.fillText(s, x, y); };
    for (const o of l) {
      const h = Math.min(1.6, z1(o) * 0.18); if (o.t === 'zone') { c.fillStyle = 'rgba(255,201,51,.28)'; U.circ(c, o.x, o.y, o.r); c.fill(); c.strokeStyle = '#ffc933'; c.lineWidth = 0.22; c.stroke(); txt('Zone', o.x, o.y, 1.3); continue; }
      if (o.t === 'dep') { pions(c, o, p, o.x, o.y, 0.85); continue; }
      if (o.t === 'drapeau') { trait(c, [[o.x, o.y + 0.9], [o.x, o.y - 1.5]], '#fff', 0.2); c.fillStyle = CE[o.e]; c.beginPath(); c.moveTo(o.x, o.y - 1.5); c.lineTo(o.x + 1.7, o.y - 0.9); c.lineTo(o.x, o.y - 0.2); c.fill(); c.strokeStyle = CE[o.e]; c.lineWidth = 0.18; U.circ(c, o.x, o.y + 0.7, 0.9); c.stroke(); continue; }
      if (o.t === 'arbre') { c.fillStyle = 'rgba(20,24,58,.25)'; U.circ(c, o.x + h, o.y + h, o.r); c.fill(); c.globalAlpha = 0.82; c.fillStyle = '#4c9a48'; U.circ(c, o.x, o.y, o.r); c.fill(); c.fillStyle = '#66b45c'; U.circ(c, o.x - o.r * 0.25, o.y - o.r * 0.25, o.r * 0.55); c.fill(); c.globalAlpha = 1; c.fillStyle = '#735033'; U.circ(c, o.x, o.y, 0.28); c.fill(); continue; }
      if (o.t === 'lampe') { c.fillStyle = 'rgba(255,240,180,.4)'; U.circ(c, o.x, o.y, 1); c.fill(); c.fillStyle = '#404558'; U.circ(c, o.x, o.y, 0.3); c.fill(); continue; }
      const r = o.t === 'caisse' ? [o.x - o.s / 2, o.y - o.s / 2, o.s, o.s] : [o.x, o.y, o.l, o.h2], col = { plateforme: '#b8854f', rampe: '#bdbfc2', caisse: '#b8854f' }[o.t] || T[o.c], [x, y, w, d] = r, k = Math.min(w, d); c.fillStyle = 'rgba(20,24,58,.28)'; c.fillRect(x + h, y + h, w, d); c.globalAlpha = o.t === 'plateforme' || z0(o) > 1.7 ? 0.78 : 1; c.fillStyle = col; c.fillRect(x, y, w, d); c.globalAlpha = 1;
      if (o.t === 'conteneur') for (let q = 0.4; q < Math.max(w, d); q += 0.6) { c.fillStyle = 'rgba(0,0,0,.13)'; if (w > d) c.fillRect(x + q, y, 0.2, d); else c.fillRect(x, y + q, w, 0.2); }
      if (o.t === 'maison') { c.fillStyle = '#b85c47'; c.fillRect(x - 0.25, y - 0.25, w + 0.5, d + 0.5); c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x - 0.25, y + d / 2, w + 0.5, d / 2 + 0.25); c.fillStyle = col; c.fillRect(x + w * 0.3, y + d * 0.35, w * 0.4, d * 0.3); }
      if (o.t === 'plateforme') for (let q = 1; q < w; q += 1) { c.fillStyle = 'rgba(60,35,10,.25)'; c.fillRect(x + q, y, 0.07, d); }
      if (o.t === 'rampe') { const v = [[1, 0], [0, 1], [-1, 0], [0, -1]][o.d], L = v[0] ? w : d; for (let q = 0; q < 5; q++) { c.fillStyle = `rgba(20,24,58,${0.3 - q * 0.06})`; const a = L * q / 5, e = L / 5; if (v[0]) c.fillRect(v[0] > 0 ? x + a : x + w - a - e, y, e, d); else c.fillRect(x, v[1] > 0 ? y + a : y + d - a - e, w, e); } c.save(); c.translate(x + w / 2, y + d / 2); c.rotate(Math.atan2(v[1], v[0])); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(k * 0.35, 0); c.lineTo(-k * 0.15, -k * 0.28); c.lineTo(-k * 0.15, k * 0.28); c.fill(); c.restore(); }
      if (o.t === 'caisse') { c.strokeStyle = '#8c6140'; c.lineWidth = 0.12; c.strokeRect(x + 0.06, y + 0.06, w - 0.12, d - 0.12); trait(c, [[x, y], [x + w, y + d]], '#8c6140', 0.1); } else { c.strokeStyle = 'rgba(20,24,58,.55)'; c.lineWidth = 0.07; c.strokeRect(x, y, w, d); }
      if (E.cam.s > 9 && Math.max(w, d) > 1.8) txt(`${U.r1(z1(o))} m`, x + w / 2, y + d / 2, Math.min(1, Math.max(0.55, k * 0.4)));
    }
  }
  /** Pièce de Cache-Objets : mêmes images que dans la partie. */
  const sols = new Map();
  function piece(c, p, t, W, H) {
    const id = E.c.opt.theme, k = `${id}${W}`, CV = GM.CV, vue = GM.CC.vue; let s = sols.get(k);
    if (!s) { const B = GM.CC.CARTES[id](), q = CV.sol({ W, H, s: [W / 2, H / 2], sol: B.sol, carreaux: B.carreaux }, id); if (sols.size > 5) sols.clear(); sols.set(k, (s = { im: CV.image(q.w, q.h, q.px), mur: B.mur })); }
    c.fillStyle = s.mur; c.fillRect(-0.15, -0.9, W + 0.3, 0.9); c.fillStyle = '#8a6340'; c.fillRect(-0.15, -0.98, W + 0.3, 0.12); c.fillRect(-0.15, -0.9, 0.15, H + 1); c.fillRect(W, -0.9, 0.15, H + 1); c.fillRect(-0.15, H, W + 0.3, 0.15); c.imageSmoothingEnabled = false; c.drawImage(s.im, 0, 0, W, H);
    const S = 32, l = []; c.save(); c.scale(1 / S, 1 / S);
    for (const o of p.o) { const T = P.SCH.cache.types[o.t]; if (o.t === 'dep') continue; if (T.obj !== undefined) l.push({ v: vue.vObjet(T.obj, (o.a * Math.PI) / 180), x: o.x, y: o.y, k: GM.CC.PASSE.includes(T.obj) ? o.y - 0.3 : o.y }); else if (E.act && E.act.o === o && E.act.taille) { c.fillStyle = 'rgba(255,210,63,.45)'; c.fillRect(o.x * S, o.y * S, o.l * S, o.h2 * S); } else l.push({ v: vue.vMeuble([o.t, o.x, o.y, o.l, o.h2], id), x: o.x + o.l / 2, y: o.y + o.h2 / 2, k: o.t === 'tapis' ? -1 : o.y + o.h2 }); }
    l.sort((a, b) => a.k - b.k); for (const f of l) if (f.k >= 0 && f.v.om) vue.poser(c, f.v, f.x, f.y, S, f.v.om); for (const f of l) vue.poser(c, f.v, f.x, f.y, S); c.restore(); c.imageSmoothingEnabled = true;
    const d = p.o.find((o) => o.t === 'dep'); if (d) { c.fillStyle = 'rgba(255,210,63,.3)'; U.circ(c, d.x, d.y, 1); c.fill(); pion(c, d.x, d.y, 0.55, '#ffd23f', '★'); }
  }

  /* ================= Carte ouverte ================= */
  const page = () => E.c.pages[E.pg], dim = () => E.S.dim(E.c.opt), T_ = (o) => E.S.types[o.t], V = () => VUE[E.jeu];
  const lieu = (o) => (E.S.cases ? [o.x + 0.5, o.y + 0.5] : E.S.relief ? [o.x, page().h[Math.round(o.x / 8)] - 40] : [o.x, o.y]);
  const cadre = (o) => { const T = T_(o); if (T.g === 'r') return [o.x, o.y, o.l, o.h2]; if (T.g === 'c') return P.boite(o.p); const [x, y] = lieu(o), bx = T.bx ? T.bx - 0.5 : V().rayon(o), by = T.by ? T.by - 0.5 : V().rayon(o); return [x - bx, y - by, bx * 2, by * 2]; };
  const cliche = () => JSON.stringify({ c: E.c, pg: E.pg });
  const brouillon = () => { try { localStorage.setItem('mg-carte-' + E.jeu, JSON.stringify(E.c)); } catch (e) { /* mémoire pleine : la carte reste à l'écran */ } };
  /** À appeler avant une modification : permet de l'annuler. */
  function noter() { E.passe.push(cliche()); if (E.passe.length > 80) E.passe.shift(); E.futur = []; }
  function change() { E.sale = true; clearTimeout(E.tm); E.tm = setTimeout(controler, 180); cote(); outils(); }
  function controler() { if (!E) return; clearTimeout(E.tm); E.etat = P.etat(E.c); E.sale = true; brouillon(); liste(); }
  function voyage(de, vers) { if (!de.length) return; vers.push(cliche()); const v = JSON.parse(de.pop()); E.c = v.c; E.pg = Math.min(v.pg, v.c.pages.length - 1); E.sel = null; $('edNom').value = E.c.nom; change(); }
  function ouvrirCarte(jeu, c) {
    E = { jeu, S: P.SCH[jeu], c: JSON.parse(JSON.stringify(c)), pg: 0, outil: 'choisir', sel: null, cam: null, passe: [], futur: [], etat: [], mem: {}, act: null, sale: true, pts: new Map(), miroir: false, tourne: false, g: GM.GAME_BY_ID[jeu] };
    if (E.S.cases) E.outil = 'case:#'; if (E.S.relief) E.outil = 'terrain'; if (jeu === 'karts' && !E.c.pages[0].o.length) E.outil = 'circuit'; ecran(); controler(); cancelAnimationFrame(boucle); boucle = requestAnimationFrame(tour);
  }
  /** Ajoute un objet, ou déplace celui qui est unique. Renvoie l'objet posé, ou null. */
  function poserObjet(v) {
    const T = E.S.types[v.t], p = page(), un = p.o.find((o) => o.t === v.t && (T.un || (T.eq && o.e === v.e))), n = p.o.filter((o) => o.t === v.t && P.utile(E.S, E.c.opt, o)).length;
    if (!un && T.dep && !P.equipes(E.c.opt) && E.c.opt.places && n >= E.c.opt.places) { dire(`Les ${n} départs sont déjà posés. Déplace-les, ou augmente « Joueurs max. ».`); return null; }
    if (!un && (n >= (T.max || E.S.max) || p.o.length >= E.S.max)) { dire(`Limite atteinte : ${T.max || E.S.max} au maximum.`); return null; }
    const o = P.objet(E.S, E.c.opt, Object.assign({}, E.mem[v.t], un && !T.traj ? un : {}, v)); if (!o) return null; noter(); if (un) p.o[p.o.indexOf(un)] = o; else p.o.push(o);
    if (E.S.cases && T.g === 'p') { const [W] = dim(), g = [...p.g]; if (g[o.x + o.y * W] === '#') { g[o.x + o.y * W] = E.S.vide; p.g = g.join(''); } } E.sel = o; return o;
  }
  function remplacer(o, v) { const n = P.objet(E.S, E.c.opt, Object.assign({}, o, v)); if (n) Object.assign(o, n); }
  function supprimer(o) { const l = page().o, i = l.indexOf(o); if (i < 0) return; noter(); l.splice(i, 1); E.sel = null; change(); }
  function dupliquer(o) { const T = T_(o), k = E.S.pas < 1 ? 1 : E.S.cases ? 1 : 30; if (T.un || T.eq) return dire('Cet élément est unique.'); poserObjet(Object.assign(JSON.parse(JSON.stringify(o)), T.g === 'c' ? { p: o.p.map(([x, y]) => [x + k, y + k]) } : { x: o.x + k, y: o.y + k })); change(); }
  function tourner(o) { const T = T_(o), ch = (T.champs || []).find((c) => c[0] === 'd' || c[0] === 's' || c[0] === 'a'); noter(); const v = {}; if (T.g === 'r') { v.l = o.h2; v.h2 = o.l; v.x = o.x + (o.l - o.h2) / 2; v.y = o.y + (o.h2 - o.l) / 2; } if (ch && Array.isArray(ch[2])) { const l = ch[2].map((x) => x[0]); v[ch[0]] = l[(l.indexOf(o[ch[0]]) + 1) % l.length]; } else if (ch && ch[0] === 'a' && E.jeu === 'cache') v.a = (o.a + 45) % 360; remplacer(o, v); change(); }
  const tournable = (o) => { const T = T_(o); return T.g === 'r' || E.jeu === 'cache' && T.obj !== undefined || o.t === 'ligne'; };

  /* ================= Pointeur ================= */
  const monde = (e) => { const r = $('edCv').getBoundingClientRect(); return [(e.clientX - r.left - E.cam.x) / E.cam.s, (e.clientY - r.top - E.cam.y) / E.cam.s]; };
  function poignees(o) {
    const T = T_(o), l = []; if (T.g === 'r') { for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) l.push([o.x + o.l * a, o.y + o.h2 * b, 'coin', a, b]); if (T.traj) l.push([o.x + o.dx + o.l / 2, o.y + o.dy + o.h2 / 2, 'traj']); }
    if (T.g === 'c') o.p.forEach((p, i) => l.push([p[0], p[1], 'pt', i])); if (T.g === 'p' && (T.champs || []).some((c) => c[0] === 'r')) { const b = o.t === 'balancier' && o.y >= 300 ? [0, -1] : o.t === 'balancier' ? [0, 1] : [1, 0]; l.push([o.x + b[0] * o.r, o.y + b[1] * o.r, 'rayon']); } return l;
  }
  function sous(x, y) {
    const l = page().o, m = 6 / E.cam.s; for (let i = l.length - 1; i >= 0; i--) { const o = l[i], T = T_(o); if (!P.utile(E.S, E.c.opt, o)) continue; if (T.g === 'p') { const [a, b, w, h] = cadre(o); if (x > a - m && x < a + w + m && y > b - m && y < b + h + m) return o; } }
    let b = null, ba = 1e12; for (const o of l) { const T = T_(o); if (T.g === 'p' || !P.utile(E.S, E.c.opt, o)) continue; let ok; if (T.g === 'r') ok = x > o.x - m && y > o.y - m && x < o.x + o.l + m && y < o.y + o.h2 + m; else if (o.t === 'circuit') ok = P.distPoly(o.p, x, y) < 95; else ok = P.dansPoly(o.p, x, y); const a = T.g === 'c' ? P.aire(o.p) : o.l * o.h2; if (ok && a <= ba) { ba = a; b = o; } } return b;
  }
  /** Peint les cases entre deux points. */
  function peindre(x0, y0, x1, y1, v) {
    const [W, H] = dim(), g = [...page().g], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 3)); for (let k = 0; k <= n; k++) { const x = Math.floor(x0 + (x1 - x0) * k / n), y = Math.floor(y0 + (y1 - y0) * k / n); for (const X of E.miroir ? [x, W - 1 - x] : [x]) if (X > 0 && y > 0 && X < W - 1 && y < H - 1 && !(v === '#' && page().o.some((o) => T_(o).g === 'p' && Math.abs(o.x - X) < (T_(o).bx || 1) && Math.abs(o.y - y) < (T_(o).by || 1) && P.utile(E.S, E.c.opt, o)))) g[X + y * W] = v; } page().g = g.join(''); E.sale = true;
  }
  function creuser(x0, y0, x1, y1) { const h = page().h, R = E.S.relief; if (x1 < x0) [x0, y0, x1, y1] = [x1, y1, x0, y0]; for (let i = Math.max(0, Math.floor(x0 / 8)); i <= Math.min(R.n - 1, Math.ceil(x1 / 8)); i++) { const t = x1 - x0 < 1 ? 0 : U.clamp((i * 8 - x0) / (x1 - x0), 0, 1); h[i] = Math.round(U.clamp(y0 + (y1 - y0) * t, R.min, R.max)); } E.sale = true; }
  function lisser(x) { const h = page().h, a = h.slice(), i0 = Math.round(x / 8); for (let i = Math.max(1, i0 - 10); i <= Math.min(h.length - 2, i0 + 10); i++) h[i] = Math.round((a[i - 1] + a[i] * 2 + a[i + 1]) / 4); E.sale = true; }
  function appui(e) {
    const cv = $('edCv'); e.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* déjà relâché */ } E.pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (E.pts.size === 2) { if (E.act && E.act.annule) voyage(E.passe, []); E.act = { k: 'pince' }; pince(true); return; } if (E.pts.size > 2) return; const [x, y] = monde(e), o0 = E.outil;
    if (e.button === 1 || E.espace) { E.act = { k: 'vue', x: e.clientX, y: e.clientY }; return; } if (e.button === 2) { const o = sous(x, y); if (o) { E.sel = o; choisir('choisir'); change(); } return; }
    if (E.sel && o0 !== 'gomme' && !o0.startsWith('case:')) { let b = null, bd = (e.pointerType === 'touch' ? 24 : 12) / E.cam.s; for (const q of poignees(E.sel)) { const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; b = q; } } if (b) { noter(); E.act = { k: 'poignee', o: E.sel, q: b, d: JSON.parse(JSON.stringify(E.sel)), taille: b[2] === 'coin', annule: 1 }; return; } }
    if (o0.startsWith('case:')) { noter(); E.act = { k: 'peindre', v: o0.slice(5), x, y, annule: 1 }; peindre(x, y, x, y, E.act.v); return; }
    if (o0 === 'terrain' || o0 === 'lisser') { noter(); E.act = { k: o0, x, y, annule: 1 }; if (o0 === 'lisser') lisser(x); return; }
    if (o0 === 'gomme') { noter(); E.act = { k: 'gomme', annule: 1 }; gommer(x, y); return; }
    const o = sous(x, y); if (o0 === 'choisir' || (o && T_(o).g === 'p' && cleOutil(o) === o0) || (o && o === E.sel && T_(o).g !== 'c')) { E.sel = o; if (o) { E.act = { k: 'bouger', o, x, y, d: JSON.parse(JSON.stringify(o)) }; } else E.act = { k: 'vue', x: e.clientX, y: e.clientY }; change(); return; }
    const [t, eq] = o0.split(':'), T = E.S.types[t]; if (!T) return;
    if (T.g === 'p') { const q = poserObjet(Object.assign({ t, x: E.S.cases ? Math.floor(x) : x, y: E.S.cases ? Math.floor(y) : y }, eq === undefined ? {} : { e: +eq })); if (q) E.act = { k: 'bouger', o: q, x, y, d: JSON.parse(JSON.stringify(q)), deja: 1, annule: 1 }; change(); return; }
    if (T.g === 'c') { E.act = { k: 'contour', t, l: [[x, y]] }; E.sel = null; return; }
    E.act = { k: 'tracer', t, x, y, X: x, Y: y };
  }
  const cleOutil = (o) => (T_(o).dep || T_(o).eq ? (T_(o).dep && !P.equipes(E.c.opt) ? o.t : `${o.t}:${o.e}`) : o.t);
  function gommer(x, y) { const o = sous(x, y); if (o) { page().o.splice(page().o.indexOf(o), 1); E.sel = null; E.sale = true; } else if (E.S.cases) peindre(x, y, x, y, E.S.vide); }
  function glisse(e) {
    if (!E) return; if (E.pts.has(e.pointerId)) E.pts.set(e.pointerId, [e.clientX, e.clientY]); const A = E.act; E.sale = true; if (!E.cam) return; const [x, y] = monde(e); E.souris = [x, y]; if (!A) return;
    if (A.k === 'pince') return pince(false); if (A.k === 'vue') { E.cam.x += e.clientX - A.x; E.cam.y += e.clientY - A.y; A.x = e.clientX; A.y = e.clientY; E.libre = true; return; }
    if (A.k === 'peindre') { peindre(A.x, A.y, x, y, A.v); A.x = x; A.y = y; } else if (A.k === 'terrain') { creuser(A.x, A.y, x, y); A.x = x; A.y = y; } else if (A.k === 'lisser') lisser(x); else if (A.k === 'gomme') gommer(x, y);
    else if (A.k === 'contour') { const q = A.l[A.l.length - 1]; if (Math.hypot(q[0] - x, q[1] - y) > 5 / E.cam.s) A.l.push([x, y]); } else if (A.k === 'tracer') { A.X = x; A.Y = y; }
    else if (A.k === 'bouger') { const dx = x - A.x, dy = y - A.y; if (!A.deja) { if (Math.hypot(dx, dy) * E.cam.s < 4) return; A.deja = 1; noter(); } if (T_(A.o).g === 'c') { const [W, H] = dim(), b = P.boite(A.d.p), m = T_(A.o).marge || 0, X = U.clamp(dx, m - b[0], W - m - b[0] - b[2]), Y = U.clamp(dy, m - b[1], H - m - b[1] - b[3]); remplacer(A.o, { p: A.d.p.map((p) => [p[0] + X, p[1] + Y]) }); } else remplacer(A.o, { x: A.d.x + dx, y: A.d.y + dy }); }
    else if (A.k === 'poignee') {
      const [, , k, a, b] = A.q, d = A.d; if (k === 'pt') { const p = d.p.slice(); p[a] = [x, y]; remplacer(A.o, { p }); } else if (k === 'traj') remplacer(A.o, { dx: x - d.x - d.l / 2, dy: y - d.y - d.h2 / 2 }); else if (k === 'rayon') remplacer(A.o, { r: Math.hypot(x - d.x, y - d.y) });
      else { const fx = a ? d.x : d.x + d.l, fy = b ? d.y : d.y + d.h2, q = P.objet(E.S, E.c.opt, Object.assign({}, d, { l: Math.abs(x - fx), h2: Math.abs(y - fy) })); remplacer(A.o, { l: q.l, h2: q.h2, x: x < fx ? fx - q.l : fx, y: y < fy ? fy - q.h2 : fy }); }
    }
  }
  function lache(e) {
    if (!E) return; E.pts.delete(e.pointerId); const A = E.act; if (!A) return; if (A.k === 'pince') { if (!E.pts.size) E.act = null; return; } E.act = null; E.sale = true; if (e.type === 'pointercancel' && (A.k === 'contour' || A.k === 'tracer')) return;
    if (A.k === 'contour') {
      let l = A.l; const L = l.reduce((s, p, i) => s + (i ? Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0), kart = A.t === 'circuit';
      if (l.length < 6 || L * E.cam.s < 60) { if (kart) return dire('Garde le bouton appuyé et dessine toute la boucle du circuit.'); const [x, y] = l[0]; l = Array.from({ length: 24 }, (_, k) => [x + Math.cos(k / 24 * TAU) * (80 + 10 * Math.sin(k)), y + Math.sin(k / 24 * TAU) * 55]); } // simple clic : une forme toute prête
      if (P.aire(l) < (kart ? 150000 : 700)) return dire('Forme trop petite : fais le tour complet en gardant le bouton appuyé.'); poserObjet({ t: A.t, p: P.contour(l, kart ? 105 : 24, kart ? 80 : 70, kart ? 4 : 1) }); if (kart) choisir('ligne'); change(); return;
    }
    if (A.k === 'tracer') {
      const T = E.S.types[A.t], dx = A.X - A.x, dy = A.Y - A.y; let v; if (Math.hypot(dx, dy) * E.cam.s < 8) { let [l, h] = T.def; if (E.tourne) [l, h] = [h, l]; v = { x: A.x - l / 2, y: A.y - h / 2, l, h2: h }; } else { const q = P.objet(E.S, E.c.opt, { t: A.t, x: 0, y: 0, l: Math.abs(dx), h2: Math.abs(dy) }); v = { l: q.l, h2: q.h2, x: dx < 0 ? A.x - q.l : A.x, y: dy < 0 ? A.y - q.h2 : A.y }; }
      if (T.traj && !(E.mem[A.t] && (E.mem[A.t].dx || E.mem[A.t].dy))) { const [W, H] = dim(); if (A.t === 'ascenseur') v.dx = v.x + v.l + 250 < W ? 250 : -250; else v.dy = v.y + v.h2 + 180 < H ? 180 : -180; } poserObjet(Object.assign({ t: A.t }, v)); change(); return;
    }
    if (A.k !== 'vue') change();
  }
  function pince(debut) { const l = [...E.pts.values()], r = $('edCv').getBoundingClientRect(), x = (l[0][0] + l[1][0]) / 2 - r.left, y = (l[0][1] + l[1][1]) / 2 - r.top, d = Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) || 1, A = E.act; if (!debut) { zoomer(d / A.d, A.x, A.y); E.cam.x += x - A.x; E.cam.y += y - A.y; } A.x = x; A.y = y; A.d = d; E.libre = true; }
  function zoomer(k, x, y) { const s = U.clamp(E.cam.s * k, E.base * 0.6, E.base * 9), q = s / E.cam.s; E.cam.x = x - (x - E.cam.x) * q; E.cam.y = y - (y - E.cam.y) * q; E.cam.s = s; E.libre = true; E.sale = true; }
  function cadrer() { const cv = $('edCv'), [W, H] = dim(), m = V().marge, w = cv.clientWidth, h = cv.clientHeight, s = Math.min(w / (W + 2 * m), h / (H + 2 * m)); E.base = s; E.cam = { s, x: (w - W * s) / 2, y: (h - H * s) / 2 }; E.libre = false; E.sale = true; }

  /* ================= Image ================= */
  function tour(ms) {
    if (!E || $('editeur').hidden) { boucle = 0; return; } boucle = requestAnimationFrame(tour); const cv = $('edCv'); if (!cv) return; const d = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); if (!E.libre || !E.cam) cadrer(); E.sale = true; } if (!E.cam) cadrer(); if (!E.sale && !V().anime && !(E.repere && ms < E.repere[2])) return; E.sale = false;
    const c = cv.getContext('2d'), [W, H] = dim(), p = page(), k = 1 / E.cam.s; c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = V().fond; c.fillRect(0, 0, w, h); c.translate(E.cam.x, E.cam.y); c.scale(E.cam.s, E.cam.s); c.save(); V().carte(c, p, ms / 1000, W, H); c.restore(); c.setLineDash([]);
    const A = E.act, or = '#ffd23f', enc = '#14183a';
    if (A && A.k === 'contour') { c.lineJoin = 'round'; trait(c, A.l, enc, 7 * k); trait(c, A.l, or, 4 * k); c.setLineDash([6 * k, 6 * k]); trait(c, [A.l[A.l.length - 1], A.l[0]], or, 2 * k); c.setLineDash([]); }
    if (A && A.k === 'tracer') { c.fillStyle = 'rgba(255,210,63,.35)'; c.fillRect(Math.min(A.x, A.X), Math.min(A.y, A.Y), Math.abs(A.X - A.x), Math.abs(A.Y - A.y)); c.strokeStyle = or; c.lineWidth = 2 * k; c.strokeRect(Math.min(A.x, A.X), Math.min(A.y, A.Y), Math.abs(A.X - A.x), Math.abs(A.Y - A.y)); }
    if (E.S.cases && E.souris && !E.outil.startsWith('choisir')) { const [x, y] = E.souris; if (x > 0 && y > 0 && x < W && y < H) for (const X of E.miroir && E.outil.startsWith('case:') ? [Math.floor(x), W - 1 - Math.floor(x)] : [Math.floor(x)]) { c.strokeStyle = or; c.lineWidth = 2.5 * k; c.strokeRect(X, Math.floor(y), 1, 1); } }
    if (E.miroir) { c.setLineDash([8 * k, 6 * k]); trait(c, [[W / 2, 0], [W / 2, H]], 'rgba(255,210,63,.8)', 2 * k); c.setLineDash([]); }
    if (E.sel) {
      const o = E.sel, [x, y, a, b] = cadre(o), m = 4 * k; if (T_(o).g !== 'c') { c.strokeStyle = enc; c.lineWidth = 5 * k; c.strokeRect(x - m, y - m, a + 2 * m, b + 2 * m); c.strokeStyle = or; c.lineWidth = 2.5 * k; c.strokeRect(x - m, y - m, a + 2 * m, b + 2 * m); } else trait(c, o.p.concat([o.p[0]]), or, 2.5 * k);
      for (const q of poignees(o)) { const r = (q[2] === 'pt' ? 5 : 7) * k; c.fillStyle = q[2] === 'traj' ? '#ff4d6d' : '#fff'; c.strokeStyle = enc; c.lineWidth = 2 * k; U.circ(c, q[0], q[1], r); c.fill(); c.stroke(); }
    }
    if (E.repere && ms < E.repere[2]) { const [x, y] = E.repere, r = (22 + 10 * Math.sin(ms / 110)) * k; c.strokeStyle = '#fff'; c.lineWidth = 8 * k; U.circ(c, x, y, r); c.stroke(); c.strokeStyle = '#ff2e4d'; c.lineWidth = 4 * k; c.stroke(); }
  }

  /* ================= Panneaux ================= */
  const dire = (t) => GM.App.toast(t);
  function choisir(k) { E.outil = k; if (k !== 'choisir') E.sel = null; E.sale = true; outils(); cote(); aide(); }
  const AIDE = { r: 'Clique pour poser, ou glisse pour choisir la taille.', p: 'Clique à l’endroit voulu.', c: 'Garde le bouton appuyé et dessine le contour. Un simple clic pose une forme toute prête.' };
  function aide() { const k = E.outil, T = E.S.types[k.split(':')[0]]; $('edAide').textContent = k === 'choisir' ? 'Clique un élément pour le régler ou le déplacer. Molette ou deux doigts : zoom.' : k === 'gomme' ? 'Passe sur ce que tu veux effacer.' : k.startsWith('case:') ? 'Peins les cases en gardant le bouton appuyé.' : k === 'terrain' ? 'Dessine la ligne du sol d’un bout à l’autre.' : k === 'lisser' ? 'Passe sur les bosses pour les adoucir.' : k === 'circuit' ? 'Garde le bouton appuyé et dessine toute la boucle du circuit.' : T.traj ? 'Pose-le, puis tire le point rose jusqu’à la fin de son trajet.' : AIDE[T.g]; }
  function listeOutils() {
    const S = E.S, o = E.c.opt, l = [['choisir', 'Sélection'], ['gomme', 'Gomme']]; if (S.relief) l.push(['terrain', 'Dessiner le sol'], ['lisser', 'Adoucir']); for (const k in S.cases || {}) l.push([`case:${k}`, S.cases[k]]);
    for (const t in S.types) { const T = S.types[t]; if (T.si && !T.si(o)) continue; if (T.dep && P.equipes(o)) for (let e = 0; e < o.eq; e++) l.push([`${t}:${e}`, `Départ ${P.EQ[e]}`]); else if (T.eq) for (let e = 0; e < 2; e++) l.push([`${t}:${e}`, `${T.nom} ${P.EQ[e]}`]); else l.push([t, T.nom, T.gr]); } return l;
  }
  function outils() {
    const box = $('edOutils'), l = listeOutils(); if (!l.some((x) => x[0] === E.outil)) E.outil = 'choisir'; const sig = l.map((x) => x[0]).join() + E.c.opt.theme;
    if (box.dataset.sig !== E.jeu + sig) { box.dataset.sig = E.jeu + sig; let gr; box.innerHTML = l.map(([k, n, g]) => { const t = g !== gr ? `<h4>${esc(g || '')}</h4>` : ''; gr = g; return `${g ? t : ''}<button type="button" data-o="${esc(k)}"><canvas width="68" height="68"></canvas><span>${esc(n)}</span></button>`; }).join(''); box.querySelectorAll('[data-o]').forEach((b) => { b.onclick = () => choisir(b.dataset.o); icone(b.querySelector('canvas'), b.dataset.o); }); }
    box.querySelectorAll('[data-o]').forEach((b) => { b.classList.toggle('on', b.dataset.o === E.outil); b.setAttribute('aria-pressed', b.dataset.o === E.outil); }); $('edAnn').disabled = !E.passe.length; $('edRef').disabled = !E.futur.length;
  }
  const SIGNE = { choisir: 'M20 12l30 26-14 2 8 15-7 4-8-16-9 10z', gomme: 'M14 42l24-26 16 14-20 22H22zM26 29l17 15', terrain: 'M8 50c10-26 18-26 26-10s16 8 26-14', lisser: 'M8 44c12-10 18 6 28-2s14-2 24-4M8 26l8-8 8 8 8-8 8 8 8-8 8 8' };
  /** Vignette d'un outil : le vrai dessin de l'élément, seul au milieu d'une petite carte. */
  function icone(cv, k) {
    const c = cv.getContext('2d'); if (SIGNE[k]) { c.strokeStyle = '#14183a'; c.lineWidth = 5; c.lineJoin = c.lineCap = 'round'; const q = new Path2D(SIGNE[k]); if (k === 'choisir') { c.fillStyle = '#14183a'; c.fill(q); } else c.stroke(q); return; }
    const S = E.S, [t, e] = k.split(':'), T = S.types[t], garde = E, [W, H] = dim(), vide = P.page(S, E.c.opt, {}); let b;
    if (k.startsWith('case:')) { const g = [...vide.g].fill('#' === e ? S.vide : e); for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) if (e !== '#' || (x === 1 && y === 1)) g[4 + x + (4 + y) * W] = e; vide.g = g.join(''); b = [4.6, 4.6, 1.8, 1.8]; }
    else {
      const o = P.objet(S, E.c.opt, T.g === 'c' ? { t, p: Array.from({ length: 16 }, (_, i) => (t === 'circuit' ? [1200 + Math.cos(i / 16 * TAU) * 900, 850 + Math.sin(i / 16 * TAU) * 560] : [500 + Math.cos(i / 16 * TAU) * 95, 300 + Math.sin(i / 16 * TAU) * 70])) } : Object.assign({ t, x: W / 2, y: H / 2, l: T.def && T.def[0], h2: T.def && T.def[1], e: e === undefined ? 0 : +e }, t === 'moulin' ? { r: 70 } : t === 'balancier' ? { r: 100 } : t === 'zone' ? { r: 3 } : {})); if (!o) return; vide.o = [o]; E = Object.assign({}, garde, { act: null, cam: { s: 1 } }); const pg = garde.c.pages; E.c = Object.assign({}, garde.c, { pages: [vide] }); E.pg = 0; b = cadre(o); if (t === 'trou') b = [b[0] - 10, b[1] - 60, 74, 84]; if (t === 'moulin') b = [o.x - 80, o.y - 80, 160, 160]; if (t === 'balancier') b = [o.x - 60, o.y - 120, 120, 130]; if (t === 'zone' || t === 'arbre') b = [o.x - 3.2, o.y - 3.2, 6.4, 6.4]; if (t === 'dep' && S.relief) b = [b[0], b[1] - 25, b[2], b[3] + 40]; void pg;
    }
    try { const s = Math.min(60 / b[2], 60 / b[3], E.jeu === 'cache' ? 34 : 1e9); c.save(); c.beginPath(); c.rect(0, 0, 68, 68); c.clip(); c.translate(34 - (b[0] + b[2] / 2) * s, 34 - (b[1] + b[3] / 2) * s); c.scale(s, s); VUE[garde.jeu].carte(c, vide, 0.4, W, H); c.restore(); } finally { E = garde; }
  }
  const choix = (id, l, vals, v) => `<div class="prm sel"><label>${esc(l)}<select ${id}>${vals.map(([x, n]) => `<option value="${esc(String(x))}" ${x === v ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>`;
  function cote() {
    const S = E.S, o = E.sel, opt = E.c.opt, T = o && T_(o), box = $('edRegl'), f = document.activeElement; if (f && box.contains(f) && f.type === 'range') return; // curseur en main : ne pas le remplacer
    box.innerHTML = (S.pages > 1 ? `<div class="ed-pages" role="group" aria-label="Trous">${E.c.pages.map((_, i) => `<button type="button" data-pg="${i}" class="${i === E.pg ? 'on' : ''}">${i + 1}</button>`).join('')}${E.c.pages.length < S.pages ? '<button type="button" data-pg="+" title="Ajouter un trou" aria-label="Ajouter un trou">+</button>' : ''}</div><div class="prm"><label>Par du trou ${E.pg + 1}<output>${page().par}</output><input type="range" min="1" max="9" value="${page().par}" id="edPar"></label></div>${E.c.pages.length > 1 ? `<button type="button" class="link" id="edSupPg">Supprimer le trou ${E.pg + 1}</button>` : ''}` : '')
      + S.opts.filter((p) => !p.si || p.si(opt)).map((p) => choix(`data-opt="${p.k}"`, p.l, p.vals, opt[p.k])).join('') + (S.cases ? `<div class="prm"><label class="check"><input type="checkbox" id="edMir" ${E.miroir ? 'checked' : ''}> Peindre en miroir (gauche et droite)</label></div>` : '')
      + (o ? `<div class="ed-sel"><h4>${esc(T.nom)}</h4>${(T.champs || []).map((c) => (Array.isArray(c[2]) ? choix(`data-ch="${c[0]}"`, c[1], c[2], o[c[0]]) : `<div class="prm"><label>${esc(c[1])}<output>${o[c[0]]}${c[6]}</output><input type="range" min="${c[2]}" max="${c[3]}" step="${c[4]}" value="${o[c[0]]}" data-ch="${c[0]}"></label></div>`)).join('')}<div class="ed-act">${tournable(o) ? '<button type="button" id="edTourner">Tourner</button>' : ''}${T.un || T.eq ? '' : '<button type="button" id="edDup">Dupliquer</button>'}<button type="button" id="edSup">Supprimer</button></div></div>` : '');
    const q = (s, fn) => box.querySelectorAll(s).forEach(fn);
    q('[data-pg]', (b) => (b.onclick = () => { if (b.dataset.pg === '+') { noter(); E.c.pages.push(P.page(S, opt, {})); E.pg = E.c.pages.length - 1; } else E.pg = +b.dataset.pg; E.sel = null; change(); })); if ($('edSupPg')) $('edSupPg').onclick = () => { noter(); E.c.pages.splice(E.pg, 1); E.pg = Math.max(0, E.pg - 1); E.sel = null; change(); };
    if ($('edPar')) { $('edPar').onpointerdown = noter; $('edPar').oninput = (e) => { page().par = +e.target.value; e.target.closest('label').querySelector('output').textContent = e.target.value; change(); }; } if ($('edMir')) $('edMir').onchange = (e) => { E.miroir = e.target.checked; E.sale = true; };
    q('[data-opt]', (s) => (s.onchange = () => { const p = S.opts.find((x) => x.k === s.dataset.opt); noter(); regler(p.k, p.vals.find(([v]) => String(v) === s.value)[0]); }));
    q('[data-ch]', (s) => { const c = T.champs.find((x) => x[0] === s.dataset.ch), met = (v) => { remplacer(o, { [c[0]]: v }); const m = E.mem[o.t] || (E.mem[o.t] = {}); m[c[0]] = o[c[0]]; E.sale = true; clearTimeout(E.tm); E.tm = setTimeout(controler, 180); }; if (s.tagName === 'SELECT') s.onchange = () => { noter(); met(c[2].find(([v]) => String(v) === s.value)[0]); cote(); }; else { let pris = false; s.oninput = () => { if (!pris) { pris = true; noter(); } met(+s.value); s.closest('label').querySelector('output').textContent = o[c[0]] + c[6]; }; s.onchange = () => { pris = false; outils(); }; } });
    if ($('edSup')) $('edSup').onclick = () => supprimer(o); if ($('edDup')) $('edDup').onclick = () => dupliquer(o); if ($('edTourner')) $('edTourner').onclick = () => tourner(o);
  }
  /** Option de la carte ; en changeant de taille, on garde ce qui tient encore dedans. */
  function regler(k, v) {
    const S = E.S, [W0, H0] = dim(); E.c.opt = P.options(S, Object.assign({}, E.c.opt, { [k]: v })); const [W, H] = dim(); E.sel = null;
    if (W !== W0 || H !== H0) { E.c.pages = E.c.pages.map((p) => { const q = Object.assign({}, p); if (S.cases) { let g = ''; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g += x < W0 - 1 && y < H0 - 1 ? p.g[x + y * W0] : S.vide; q.g = g; } return P.page(S, E.c.opt, q); }); E.cam = null; } change();
  }
  function liste() {
    const ko = E.etat.filter((r) => !r.ok), box = $('edListe'); box.innerHTML = E.etat.map((r, i) => `<li class="${r.ok ? 'ok' : 'ko'}">${!r.ok && (r.x !== undefined || E.c.pages.length > 1) ? `<button type="button" data-i="${i}">${esc(r.t)}</button>` : `<span>${esc(r.t)}</span>`}</li>`).join('');
    box.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => { const r = E.etat[b.dataset.i]; E.pg = r.page; E.sel = null; if (r.x !== undefined) { const d = E.S.cases ? 0.5 : 0; E.repere = [r.x + d, r.y + d, performance.now() + 3000]; if (E.libre) cadrer(); } $('editeur').classList.remove('volet'); change(); }));
    $('edSave').disabled = $('edTest').disabled = $('edLien').disabled = ko.length > 0; $('edSave').title = $('edTest').title = ko.length ? 'Complète d’abord la liste « Avant d’enregistrer »' : ''; $('edVolet').textContent = ko.length ? `Réglages · ${ko.length} à faire` : 'Réglages · prête'; $('edBilan').textContent = ko.length ? `Encore ${ko.length} chose${ko.length > 1 ? 's' : ''} à faire avant d’enregistrer` : 'Carte complète : tu peux l’enregistrer';
  }

  /* ================= Fichier ================= */
  const slug = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'carte';
  const HORS = 'Dans l’appli Android, les fichiers de carte ne passent pas : ouvre le site dans ton navigateur.';
  function enregistrer() {
    controler(); if (E.etat.some((r) => !r.ok)) return; if (APPLI) return dire(HORS); if (!E.c.nom.trim()) { $('edNom').focus(); return dire('Donne d’abord un nom à ta carte.'); }
    const c = P.finale(E.c), u = URL.createObjectURL(new Blob([JSON.stringify(c)], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = `${slug(c.nom)}.${E.jeu}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); P.memoire[E.jeu] = c; dire(`Carte enregistrée : ${a.download}`);
  }
  /** Fait choisir un fichier de carte. jeu : seulement une carte de ce jeu. fait(carte) n'est appelé que si elle est lisible. */
  function choisirFichier(jeu, fait) {
    if (APPLI) return dire(HORS); const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.hidden = true; document.body.append(i); i.oncancel = () => i.remove();
    i.onchange = () => { const f = i.files[0]; i.remove(); if (!f) return; if (f.size > 600000) return dire('Ce fichier est trop gros pour être une carte.'); f.text().then((t) => { const r = P.lire(t, jeu); if (r.erreur) return dire(r.erreur); fait(r.carte); }, () => dire('Impossible de lire ce fichier.')); }; i.click();
  }

  /* ================= Écrans ================= */
  function accueil() {
    E = null; $('editeur').className = 'screen'; $('editeur').innerHTML = `<div class="ed-choix"><button type="button" class="dark ed-ret" id="edRetour">Retour aux jeux</button><h1>Éditeur de carte</h1><p>Choisis un jeu, dessine ta carte, puis enregistre-la dans un fichier ou partage-la par un lien. Pour y jouer, ouvre-la avec « Map personnalisée » dans les réglages du jeu.</p>
      <button type="button" class="big" id="edOuvrir0">Ouvrir une carte enregistrée</button><div class="ed-jeux"><button type="button" id="edMots" class="gplay" style="--bg:#1f6f5c"><svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M0 0h160v90H0z" fill="#1f6f5c"/><g transform="rotate(-5 80 45)"><path d="M44 8h72v78H44z" fill="#fff6e2"/><path d="M44 8h72v12H44z" fill="#ffc53d"/><path d="M54 32h44M54 45h52M54 58h34M54 71h46" stroke="#14183a" stroke-width="5" stroke-linecap="round"/></g><path d="M112 74l28-38 9 7-28 37-11 5z" fill="#ff5d5d"/><path d="M112 74l-2 11 11-5z" fill="#14183a"/></svg><span class="gname">Éditeur de mots<small>Codenames, Time’s Up, Pendu, Pictionnary</small></span></button>${P.jeux.map((j) => { const g = GM.GAME_BY_ID[j]; let b = null; try { b = JSON.parse(localStorage.getItem('mg-carte-' + j)); } catch (e) { /* brouillon illisible */ } return `<button type="button" data-j="${j}" class="gplay" style="--bg:${g.bg}"><svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${g.art}</svg><span class="gname">${esc(g.nom)}${b ? '<small>Brouillon en cours</small>' : ''}</span></button>`; }).join('')}</div></div>`;
    $('edRetour').onclick = () => GM.App.show('hub'); $('edMots').onclick = () => GM.Mots.ouvrir(); $('edOuvrir0').onclick = () => choisirFichier(null, (c) => ouvrirCarte(c.jeu, c)); $('editeur').querySelectorAll('[data-j]').forEach((b) => (b.onclick = () => { let c = null; try { c = P.nettoyer(b.dataset.j, JSON.parse(localStorage.getItem('mg-carte-' + b.dataset.j))); } catch (e) { /* brouillon illisible : carte neuve */ } ouvrirCarte(b.dataset.j, c || P.neuve(b.dataset.j)); }));
  }
  function ecran() {
    const R = $('editeur'); R.className = 'screen ed-on'; R.innerHTML = `<header class="ed-h"><button type="button" class="dark" id="edRet">Retour</button><b>${esc(E.g.nom)}</b><input id="edNom" maxlength="40" placeholder="Nom de la carte" aria-label="Nom de la carte" autocomplete="off" value="${esc(E.c.nom)}"><span class="ed-hist"><button type="button" id="edAnn" title="Annuler (Ctrl+Z)" aria-label="Annuler">↶</button><button type="button" id="edRef" title="Rétablir (Ctrl+Y)" aria-label="Rétablir">↷</button></span><span class="ed-fin"><button type="button" class="dark" id="edVider">Tout effacer</button><button type="button" class="dark" id="edOuvrir">Ouvrir</button><button type="button" class="dark" id="edTest">Essayer</button><button type="button" class="dark" id="edLien">Partager</button><button type="button" class="big" id="edSave">Enregistrer</button></span></header>
      <nav id="edOutils" aria-label="Outils"></nav><div class="ed-vue"><canvas id="edCv" aria-label="Carte en cours de création"></canvas><p id="edAide"></p><div class="ed-zoom"><button type="button" id="edP" aria-label="Agrandir">+</button><button type="button" id="edM" aria-label="Réduire">−</button><button type="button" id="edC" title="Voir toute la carte" aria-label="Voir toute la carte">⤢</button></div><button type="button" id="edVolet" class="big">Réglages</button></div>
      <aside class="ed-cote"><button type="button" class="link ed-fermer" id="edFermer">Fermer les réglages</button><div id="edRegl"></div><h4>Avant d’enregistrer</h4><p id="edBilan" role="status"></p><ul id="edListe"></ul></aside>`;
    const cv = $('edCv'); cv.onpointerdown = appui; cv.onpointermove = glisse; cv.onpointerup = cv.onpointercancel = lache; cv.onpointerleave = () => { if (E) { E.souris = null; E.sale = true; } }; cv.oncontextmenu = (e) => e.preventDefault(); cv.onwheel = (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); zoomer(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); };
    $('edRet').onclick = () => { brouillon(); accueil(); }; $('edNom').oninput = (e) => { E.c.nom = e.target.value.slice(0, 40); clearTimeout(E.tm); E.tm = setTimeout(controler, 300); }; $('edAnn').onclick = () => voyage(E.passe, E.futur); $('edRef').onclick = () => voyage(E.futur, E.passe);
    $('edVider').onclick = () => { noter(); const n = P.neuve(E.jeu); E.c = Object.assign(n, { nom: E.c.nom, opt: E.c.opt, pages: [P.page(E.S, E.c.opt, {})] }); E.pg = 0; E.sel = null; change(); dire('Carte vidée. Le bouton ↶ la fait revenir.'); }; $('edOuvrir').onclick = () => choisirFichier(null, (c) => { brouillon(); if (c.jeu !== E.jeu) return ouvrirCarte(c.jeu, c); noter(); E.c = JSON.parse(JSON.stringify(c)); E.pg = 0; E.sel = null; E.cam = null; $('edNom').value = E.c.nom; change(); });
    $('edTest').onclick = () => { controler(); if (E.etat.every((r) => r.ok)) GM.App.essayer(P.finale(E.c)); }; $('edSave').onclick = enregistrer; $('edLien').onclick = async () => { controler(); if (E.etat.some((r) => !r.ok)) return; if (!E.c.nom.trim()) { $('edNom').focus(); return dire('Donne d’abord un nom à ta carte.'); } const c = P.finale(E.c); partager(await GM.Lien.faire('carte', c), `Carte « ${c.nom} »`); }; const mil = (k) => zoomer(k, cv.clientWidth / 2, cv.clientHeight / 2); $('edP').onclick = () => mil(1.3); $('edM').onclick = () => mil(1 / 1.3); $('edC').onclick = cadrer; $('edVolet').onclick = () => R.classList.add('volet'); $('edFermer').onclick = () => R.classList.remove('volet'); outils(); cote(); aide();
  }
  /** Fenêtre de partage : le lien contient tout, rien n'est déposé en ligne. */
  function partager(u, titre) {
    GM.App.openModal(`<h3>${esc(titre)}</h3><p class="hint">Ce lien contient tout : la personne qui l’ouvre peut jouer avec, ou le modifier. ${u.length > 1950 ? `<b>Il est long (${u.length} caractères) : Discord ne l’acceptera pas dans un message, envoie plutôt le fichier.</b>` : ''}</p>${u.length < 1200 ? `<div class="qr-g">${GM.QR.svg(u)}</div>` : ''}<textarea class="lien-t" readonly rows="3" aria-label="Lien">${esc(u)}</textarea><div class="actions"><button type="button" class="ghost" id="paNon">Fermer</button><button type="button" class="big" id="paOui">Copier le lien</button></div>`);
    $('paNon').onclick = GM.App.closeModal; $('paOui').onclick = (e) => GM.App.copier(u, e.target);
  }
  /** Contenu d'un lien ouvert dans le navigateur. Renvoie faux s'il est illisible. */
  function recevoir(type, t) {
    if (type === 'mots') return GM.Mots.recevoir(t); const r = P.lire(t, null); if (r.erreur) return false; const c = r.carte, g = GM.GAME_BY_ID[c.jeu], prete = !P.ko(c).length;
    GM.App.openModal(`<h3>Carte « ${esc(c.nom)} »</h3><p class="hint">Pour ${esc(g.nom)}. ${prete ? 'Tu peux y jouer tout de suite avec tes amis, ou l’ouvrir dans l’éditeur.' : 'Elle n’est pas terminée : ouvre-la dans l’éditeur pour la compléter.'}</p><div class="actions"><button type="button" class="ghost" id="reNon">Fermer</button><button type="button" class="ghost" id="reEd">Ouvrir dans l’éditeur</button>${prete ? '<button type="button" class="big" id="reJouer">Jouer avec cette carte</button>' : ''}</div>`);
    $('reNon').onclick = GM.App.closeModal; $('reEd').onclick = () => { GM.App.closeModal(); GM.App.show('editeur'); ouvrirCarte(c.jeu, c); }; if (prete) $('reJouer').onclick = () => { GM.App.closeModal(); GM.App.jouerAvec('carte', c.jeu, c); }; return true;
  }
  function touche(e) {
    if (!E || $('editeur').hidden || !$('modal').hidden) return; if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox') return; const k = e.key.toLowerCase(), c = e.ctrlKey || e.metaKey, o = E.sel;
    if (c && k === 'z' && !e.shiftKey) voyage(E.passe, E.futur); else if (c && (k === 'y' || k === 'z')) voyage(E.futur, E.passe); else if (c && k === 'd' && o) dupliquer(o); else if (c) return; else if ((k === 'delete' || k === 'backspace') && o) supprimer(o); else if (k === 'escape') { E.act = null; E.sel = null; choisir('choisir'); } else if (k === 'r') { if (o && tournable(o)) tourner(o); else E.tourne = !E.tourne; } else if (k === ' ') E.espace = true;
    else if (k.startsWith('arrow') && o && T_(o).g !== 'c' && e.target.type !== 'range') { const d = E.S.cases ? 1 : E.S.pas < 1 ? (e.shiftKey ? 1 : 0.25) : e.shiftKey ? 20 : 4, m = { arrowup: [0, -d], arrowdown: [0, d], arrowleft: [-d, 0], arrowright: [d, 0] }[k]; if (!e.repeat) noter(); remplacer(o, { x: o.x + m[0], y: o.y + m[1] }); change(); } else return; e.preventDefault();
  }
  addEventListener('keydown', touche); addEventListener('keyup', (e) => { if (E && e.key === ' ') E.espace = false; });
  GM.Editeur = {
    /** Ouvre l'éditeur ; revient à la carte en cours après un essai. */
    ouvrir() { GM.App.show('editeur'); if (E) { E.sale = true; E.cam = null; cancelAnimationFrame(boucle); boucle = requestAnimationFrame(tour); } else accueil(); },
    quitter() { E = null; }, choisirFichier, accueil, partager, recevoir, get etat() { return E; },
  };
})();
