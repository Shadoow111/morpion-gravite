/* Arène de Murs : traverser le plateau avant l'autre, ou lui barrer la route. Habillage : arène de sable au crépuscule, remparts de brique. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  /* Un mur est repéré par le carrefour qu'il recouvre : (x, y) entre les cases x et x+1, y et y+1. m[k] : 0 rien, 1 couché, 2 debout.
   * Le joueur 0 part du bas et vise la rangée 0 ; le joueur 1 fait l'inverse. */
  const barre = (n, m, x, y, d) => {
    const q = n - 1, a = (i, j, t) => i >= 0 && j >= 0 && i < q && j < q && m[j * q + i] === t;
    if (d === 0) return a(x, y - 1, 1) || a(x - 1, y - 1, 1); if (d === 2) return a(x, y, 1) || a(x - 1, y, 1);
    return d === 1 ? a(x, y, 2) || a(x, y - 1, 2) : a(x - 1, y, 2) || a(x - 1, y - 1, 2);
  };
  const libre = (n, m, x, y, d) => { const X = x + D[d][0], Y = y + D[d][1]; return X >= 0 && Y >= 0 && X < n && Y < n && !barre(n, m, x, y, d); };
  /** Cases où le pion w peut aller : une case, ou un saut par-dessus l'adversaire (en biais si un mur gêne). */
  function pas(n, m, p, w) {
    const x = p[w] % n, y = Math.floor(p[w] / n), o = p[1 - w], l = [];
    for (let d = 0; d < 4; d++) {
      if (!libre(n, m, x, y, d)) continue; const X = x + D[d][0], Y = y + D[d][1], k = Y * n + X;
      if (k !== o) { l.push(k); continue; }
      if (libre(n, m, X, Y, d)) l.push(k + D[d][1] * n + D[d][0]); else for (const e of [(d + 1) % 4, (d + 3) % 4]) if (libre(n, m, X, Y, e)) l.push(k + D[e][1] * n + D[e][0]);
    }
    return l;
  }
  /** Distance de chaque case à l'arrivée du joueur w (-1 : enfermée), sans tenir compte de l'autre pion. */
  function dist(n, m, w) { const t = new Int16Array(n * n).fill(-1), q = []; for (let x = 0; x < n; x++) { const k = (w ? n - 1 : 0) * n + x; t[k] = 0; q.push(k); } for (let i = 0; i < q.length; i++) { const k = q[i], x = k % n, y = (k - x) / n; for (let d = 0; d < 4; d++) if (libre(n, m, x, y, d)) { const z = k + D[d][1] * n + D[d][0]; if (t[z] < 0) { t[z] = t[k] + 1; q.push(z); } } } return t; }
  /** Pourquoi ce mur est interdit ('' s'il est permis). */
  function refus(n, m, p, k, t) {
    const q = n - 1, x = k % q, y = Math.floor(k / q); if (!(k >= 0 && k < q * q) || (t !== 1 && t !== 2)) return 'Hors du plateau';
    if (m[k] || (t === 1 ? (x > 0 && m[k - 1] === 1) || (x < q - 1 && m[k + 1] === 1) : (y > 0 && m[k - q] === 2) || (y < q - 1 && m[k + q] === 2))) return 'Il y a déjà un mur ici';
    m[k] = t; const ok = dist(n, m, 0)[p[0]] >= 0 && dist(n, m, 1)[p[1]] >= 0; m[k] = 0; return ok ? '' : 'Interdit : ce mur enfermerait un joueur';
  }

  /* ---------- Bots : recherche sur les pas et les murs qui coupent la route la plus courte ---------- */
  function route(n, m, p, w, t) { const r = []; let k = p[w]; while (t[k] > 0) { const x = k % n, y = Math.floor(k / n); let z = -1, e = 0; for (let d = 0; d < 4; d++) if (libre(n, m, x, y, d)) { const j = k + D[d][1] * n + D[d][0]; if (t[j] === t[k] - 1) { z = j; e = d; break; } } if (z < 0) break; r.push([x, y, e]); k = z; } return r; }
  function coups(n, s, w, large) {
    const l = pas(n, s.m, s.p, w).map((k) => [0, k]); if (!s.r[w]) return l;
    const q = n - 1, vu = new Set(), aj = (x, y, t) => { if (x < 0 || y < 0 || x >= q || y >= q) return; const c = (y * q + x) * 3 + t; if (!vu.has(c)) { vu.add(c); if (!refus(n, s.m, s.p, y * q + x, t)) l.push([t, y * q + x]); } };
    for (const [x, y, d] of route(n, s.m, s.p, 1 - w, dist(n, s.m, 1 - w)).slice(0, large)) if (d === 0 || d === 2) { const Y = d ? y : y - 1; aj(x, Y, 1); aj(x - 1, Y, 1); } else { const X = d === 1 ? x : x - 1; aj(X, y, 2); aj(X, y - 1, 2); }
    return l;
  }
  const jouer = (s, w, [t, k]) => { const z = { m: s.m, p: s.p.slice(), r: s.r.slice() }; if (t) { z.m = s.m.slice(); z.m[k] = t; z.r[w]--; } else z.p[w] = k; return z; };
  const but = (n, s, w) => (w ? s.p[1] >= n * (n - 1) : s.p[0] < n);
  /** Valeur pour w, qui doit jouer : écart de chemin, plus un peu pour les murs en réserve. */
  const valeur = (n, s, w) => dist(n, s.m, 1 - w)[s.p[1 - w]] - dist(n, s.m, w)[s.p[w]] + 0.5 + (s.r[w] - s.r[1 - w]) * 0.22;
  function chercher(n, s, w, d, a, z, fin) {
    if (but(n, s, 1 - w)) return -500 - d; if (d <= 0) return valeur(n, s, w); if (performance.now() > fin) throw fin;
    for (const c of coups(n, s, w, 6)) { const v = -chercher(n, jouer(s, w, c), 1 - w, d - 1, -z, -a, fin); if (v > a) a = v; if (a >= z) break; } return a;
  }
  /** Meilleur coup trouvé dans le temps donné (ms), en regardant de plus en plus loin. */
  function reflechir(n, s, w, prof, ms, flou) {
    const t = dist(n, s.m, w); let l = U.shuffle(coups(n, s, w, 99)).map((c) => ({ c, b: flou ? U.rnd(0, flou) : 0, v: 0 })); const fin = performance.now() + ms;
    // à valeur égale, on avance au lieu de tourner en rond
    l.sort((a, b) => (a.c[0] ? 50 : t[a.c[1]]) - (b.c[0] ? 50 : t[b.c[1]])); let mieux = l[0].c;
    for (let d = 0; d < prof; d++) {
      try { let a = -1e9; for (const o of l) { o.v = -1e9; o.v = -chercher(n, jouer(s, w, o.c), 1 - w, d, -1e9, -(a - o.b), d ? fin : Infinity) + o.b; if (o.v > a + 1e-6) { a = o.v; mieux = o.c; } } l = l.slice().sort((x, y) => (y.c === mieux) - (x.c === mieux) || y.v - x.v); if (a > 400) break; } catch (e) { if (e !== fin) throw e; break; }
    }
    return mieux;
  }

  class G extends GM.Base {
    constructor(c, P) { super(c, P); const n = (this.n = +c.taille); this.s = { m: new Array((n - 1) * (n - 1)).fill(0), p: [n * (n - 1) + (n >> 1), n >> 1], r: [c.murs, c.murs] }; this.w = []; this.nb = 0; this.lm = null; this.turn = U.int(0, 1); this.say(`Tirage au sort : ${P[this.turn].name} commence`); this.new(); }
    new() { this.mv = pas(this.n, this.s.m, this.s.p, this.turn); this.tm = this.cfg.turnTime; this.bt = U.rnd(0.8, 1.7); }
    fin(w) { this.sc = [w === 0 ? 1 : 0, w === 1 ? 1 : 0]; this.finish(`${this.P[w].name} gagne !`); }
    play(c) {
      const w = this.turn, n = this.n, [t, k] = c;
      if (t ? !this.s.r[w] || refus(n, this.s.m, this.s.p, k, t) : !this.mv.includes(k)) return;
      this.s = jouer(this.s, w, c); this.lm = c; this.nb++; if (t) { this.w.push([k, t, w]); this.ev('hit'); } else { this.ev('tock'); if (but(n, this.s, w)) return this.fin(w); }
      if (this.nb >= 400) {
        const d = [0, 1].map((i) => dist(n, this.s.m, i)[this.s.p[i]]); this.say('400 coups : le pion le plus proche du but gagne'); return this.fin(d[0] === d[1] ? 1 - w : d[0] < d[1] ? 0 : 1); // à distance égale, celui qui allait jouer
      }
      this.turn = 1 - w; this.new();
      // cas rarissime : entouré de murs et de l'autre pion, plus aucun pas possible
      if (!this.mv.length && !this.s.r[this.turn]) { this.say(`${this.P[this.turn].name} est coincé et passe son tour`); this.turn = w; this.new(); }
    }
    input(i, a) { if (i !== this.turn) return; if (a.t === 'p') this.play([0, a.k | 0]); if (a.t === 'm') this.play([a.o === 2 ? 2 : 1, a.k | 0]); }
    /** Coup par défaut : un pas sur le chemin le plus court, sinon le premier mur permis. */
    avancer() { const t = dist(this.n, this.s.m, this.turn); return this.mv.length ? [0, this.mv.slice().sort((a, b) => t[a] - t[b])[0]] : coups(this.n, this.s, this.turn, 99)[0]; }
    step(dt) {
      this.tm -= dt; this.info = `${Math.max(0, Math.ceil(this.tm))} s`; const w = this.turn; if (this.tm <= 0) { const c = this.avancer(); if (c) this.play(c); else { this.turn = 1 - w; this.new(); } return; }
      if (!this.bot(w) || (this.bt -= dt) > 0) return; const lv = this.cfg.bot;
      const c = lv === 0 ? (Math.random() < 0.2 ? U.pick(coups(this.n, this.s, w, 99)) : this.avancer()) : reflechir(this.n, this.s, w, lv === 1 ? 2 : 4, lv === 1 ? 25 : 70, lv === 1 ? 1.2 : 0); if (c) this.play(c); else this.tm = 0;
    }
    view(i) { return { n: this.n, p: this.s.p, w: this.w, r: this.s.r, m: i === this.turn ? this.mv : [], l: this.lm, a: this.cfg.aide ? 1 : 0 }; }
  }

  GM.engine('murs', {
    create: (c, P) => new G(c, P), nocount: true, noscore: true, fixedOrder: true, hud: 'right', pad: [12, 210, 66, 14], cursor: 'pointer', hz: 8, draw: true, board: ['taille', 'murs'], freshScore: true, pads: 'FE', tlabel: { F: 'Poser', E: 'Pivoter' },
    keys: 'Clique sur une case éclairée pour avancer, entre deux cases pour poser un mur. {E} : pivoter, {F} : poser',
    theme: { bg: '#2b1b33', fg: '#ffeeda', ac: '#ffb35c', panel: 'rgba(58,36,62,.94)', font: "'Bitter',serif", gfont: 'Bitter:wght@600;800', rad: '6px' },
    client(C) {
      const S = 100, F = 18, M = 34, RES = 58; let g = null, m = [], mur = null, note = '', nt = 0, an = null, pose = {}, cles = '', sol = null, solN = 0, dd = null;
      // chacun voit son pion en bas : le joueur 1 regarde le plateau à l'envers
      const inv = () => C.me === 1, cas = (k) => (inv() ? g.n * g.n - 1 - k : k), crx = (k) => (inv() ? (g.n - 1) * (g.n - 1) - 1 - k : k), moi = () => g && C.snap.tu === C.me && !C.snap.ov;
      /** Mur visé sous la souris ; null au milieu d'une case. */
      const vise = (x, y, large) => {
        const n = g.n, X = (x + F / 2) / S, Y = (y + F / 2) / S, gx = Math.round(X), gy = Math.round(Y), ex = Math.abs(X - gx) * S, ey = Math.abs(Y - gy) * S, z = large ? 26 : 19; if (X < -0.1 || Y < -0.1 || X > n + 0.1 || Y > n + 0.1) return null;
        const h = ey < z && gy > 0 && gy < n, v = ex < z && gx > 0 && gx < n; if (!h && !v) return null; const t = h && (!v || ey <= ex) ? 1 : 2, q = n - 1, b = (e) => U.clamp(e, 0, q - 1);
        return { t, k: t === 1 ? (gy - 1) * q + b(gx - 1) : b(gy - 1) * q + (gx - 1) };
      };
      const non = (o) => (!g.r[C.me] ? 'Tu n’as plus de murs' : refus(g.n, m, g.p, crx(o.k), o.t)), dire = (t) => { note = t; nt = 1.8; };
      const poser = () => { if (!mur || !moi()) return; const r = non(mur); if (r) return dire(r); C.send({ t: 'm', k: crx(mur.k), o: mur.t }); mur = null; };
      const brique = (c, x, y, w, h, col, a) => { // rempart en brique, à la couleur de son propriétaire
        c.save(); c.globalAlpha = a; c.fillStyle = 'rgba(30,10,30,.4)'; c.fillRect(x + 4, y + 7, w, h); c.fillStyle = U.shade(col, -0.45); c.fillRect(x, y, w, h); const lg = w > h, L = lg ? w : h, e = (lg ? h : w) / 2;
        for (let r = 0; r < 2; r++) for (let u = r ? -11 : 0; u < L; u += 22) { const p = Math.max(0, u) + 1, q = Math.min(L, u + 22) - 1; if (q <= p) continue; c.fillStyle = U.shade(col, r ? -0.12 : 0.22); if (lg) c.fillRect(x + p, y + r * e + 1, q - p, e - 2); else c.fillRect(x + r * e + 1, y + p, e - 2, q - p); } c.restore();
      };
      const mural = (c, k, t, col, a = 1, z = 1) => { const q = g.n - 1, x = k % q, y = Math.floor(k / q), L = 2 * S - F, l = L * z; if (t === 1) brique(c, x * S + (L - l) / 2, (y + 1) * S - F, l, F, col, a); else brique(c, (x + 1) * S - F, y * S + (L - l) / 2, F, l, col, a); };
      const pion = (c, x, y, col, tour, t) => {
        c.save(); c.translate(x, y); if (tour) { c.strokeStyle = '#fff3cf'; c.lineWidth = 4; c.globalAlpha = 0.55 + 0.35 * Math.sin(t * 4); U.circ(c, 0, 6, 37); c.stroke(); c.globalAlpha = 1; }
        c.fillStyle = 'rgba(40,15,30,.4)'; c.beginPath(); c.ellipse(4, 24, 29, 11, 0, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = '#2b1b33'; c.lineJoin = 'round';
        c.fillStyle = U.shade(col, -0.25); U.rr(c, -26, 11, 52, 16, 7); c.fill(); c.stroke(); c.fillStyle = col; c.beginPath(); c.moveTo(-18, 13); c.quadraticCurveTo(-7, 0, -8, -10); c.lineTo(8, -10); c.quadraticCurveTo(7, 0, 18, 13); c.closePath(); c.fill(); c.stroke();
        c.beginPath(); c.moveTo(-3, -31); c.quadraticCurveTo(4, -48, 21, -36); c.quadraticCurveTo(11, -35, 6, -27); c.closePath(); c.fillStyle = '#ffeeda'; c.fill(); c.stroke(); c.fillStyle = col; U.circ(c, 0, -18, 15); c.fill(); c.stroke(); c.fillStyle = '#2b1b33'; c.fillRect(-10, -21, 20, 5); c.fillRect(-2.5, -20, 5, 13); c.fillStyle = 'rgba(255,255,255,.45)'; U.circ(c, -6, -27, 3.5); c.fill(); c.restore();
      };
      /** Dalles de sable, peintes une fois par taille de plateau. */
      const dallage = (n) => U.bake(n * S - F, n * S - F, (c) => { const r = U.seeded(n * 31); c.fillStyle = '#5a3a4c'; c.fillRect(0, 0, n * S, n * S); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const s = S - F; c.save(); c.translate(x * S, y * S); c.fillStyle = '#8d6350'; U.rr(c, 0, 3, s, s - 3, 7); c.fill(); c.fillStyle = ['#e2b581', '#dcab76', '#e8be8c', '#d8a56f'][Math.floor(r() * 4)]; U.rr(c, 0, 0, s, s - 5, 7); c.fill(); for (let k = 0; k < 7; k++) { c.fillStyle = r() > 0.5 ? 'rgba(255,240,205,.4)' : 'rgba(120,70,50,.25)'; c.fillRect(6 + r() * (s - 16), 6 + r() * (s - 20), 3 + r() * 5, 3); } if (r() < 0.16) { c.strokeStyle = 'rgba(110,65,50,.5)'; c.lineWidth = 2; c.beginPath(); let a = r() * s, b = 0; c.moveTo(a, b); for (let k = 0; k < 3; k++) { a += (r() - 0.5) * 26; b += 9 + r() * 9; c.lineTo(a, b); } c.stroke(); } c.restore(); } });
      const viser = (x, y, e) => { if (!g) return; const doigt = !!e && e.pointerType === 'touch'; if (doigt && !C.down) return; const v = vise(x, y, doigt); if (v && moi() && g.r[C.me]) { if (!mur || mur.k !== v.k) mur = v; } else if (!doigt) mur = null; };
      return {
        key(k, e) { if (e.repeat || !g) return; if (k === 'E' && mur) mur = { k: mur.k, t: 3 - mur.t }; if (k === 'F') poser(); },
        moved: viser,
        press(x, y, b, e) {
          if (!moi()) return; const doigt = e.pointerType === 'touch', X = Math.floor((x + F / 2) / S), Y = Math.floor((y + F / 2) / S), k = X >= 0 && Y >= 0 && X < g.n && Y < g.n ? cas(Y * g.n + X) : -1, v = vise(x, y, doigt);
          if (v) { if (!g.r[C.me]) return dire('Tu n’as plus de murs'); if (doigt) { mur = v; return; } if (!mur || mur.k !== v.k) mur = v; return poser(); }
          mur = null; if (g.m.includes(k)) C.send({ t: 'p', k });
        },
        draw(c, w, h, vue, dt) {
          g = vue; const n = g.n, W = n * S - F, q = n - 1, haut = inv() ? 0 : 1, col = (i) => C.P[i].color;
          const cl = `${n}:${g.w.length}`; if (cl !== cles) { cles = cl; m = new Array(q * q).fill(0); for (const [k, t] of g.w) m[k] = t; dd = [0, 1].map((i) => dist(n, m, i)); if (!g.w.length) pose = {}; }
          if (solN !== n) { solN = n; sol = dallage(n); an = null; mur = null; } if (!moi()) mur = null;
          c.fillStyle = '#2b1b33'; c.fillRect(0, 0, w, h); const cr = c.createRadialGradient(w * 0.42, h * 0.45, 40, w * 0.42, h * 0.45, Math.max(w, h) * 0.7); cr.addColorStop(0, '#7a3f52'); cr.addColorStop(1, '#2b1b33'); c.fillStyle = cr; c.fillRect(0, 0, w, h);
          C.fit(c, W + 2 * M, W + 2 * M + 2 * RES); c.translate(M, M + RES); C.cam.x += M * C.cam.s; C.cam.y += (M + RES) * C.cam.s;
          c.fillStyle = 'rgba(20,8,25,.45)'; U.rr(c, -M + 4, -M + 10, W + 2 * M, W + 2 * M, 16); c.fill(); c.fillStyle = '#4a2d44'; U.rr(c, -M, -M, W + 2 * M, W + 2 * M, 16); c.fill();
          // chaque bord porte la couleur de celui qui doit l'atteindre
          for (const [i, y] of [[1 - haut, -M + 9], [haut, W + 9]]) { c.fillStyle = col(i); U.rr(c, 0, y, W, 16, 6); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; for (let k = 0; k < n; k++) { const x = k * S + (S - F) / 2, s = y < 0 ? 1 : -1; c.beginPath(); c.moveTo(x - 7, y + 8 + 4 * s); c.lineTo(x, y + 8 - 5 * s); c.lineTo(x + 7, y + 8 + 4 * s); c.fill(); } }
          c.drawImage(sol, 0, 0);
          const cx = (k) => (cas(k) % n) * S + (S - F) / 2, cy = (k) => Math.floor(cas(k) / n) * S + (S - F) / 2, t = performance.now() / 1000;
          if (moi()) for (const k of g.m) { const x = cx(k) - 41, y = cy(k) - 41; c.fillStyle = 'rgba(255,248,214,.5)'; U.rr(c, x, y, 82, 77, 7); c.fill(); c.strokeStyle = col(C.me); c.lineWidth = 5; U.rr(c, x + 4, y + 4, 74, 69, 6); c.stroke(); c.fillStyle = col(C.me); U.circ(c, x + 41, y + 38, 8 + 2 * Math.sin(t * 5)); c.fill(); }
          g.w.forEach(([k, o, i], j) => { pose[j] = Math.min(1, (pose[j] || 0) + dt * 5); mural(c, crx(k), o, col(i), 1, 0.3 + 0.7 * pose[j]); if (j === g.w.length - 1 && g.l && g.l[0]) { const K = crx(k), x = K % q, y = Math.floor(K / q); c.strokeStyle = '#fff3cf'; c.lineWidth = 3; if (o === 1) c.strokeRect(x * S - 2, (y + 1) * S - F - 2, 2 * S - F + 4, F + 4); else c.strokeRect((x + 1) * S - F - 2, y * S - 2, F + 4, 2 * S - F + 4); } });
          if (!an) an = g.p.map((k) => [cx(k), cy(k)]);
          for (const i of [haut, 1 - haut]) { const a = an[i], f = Math.min(1, dt * 11); a[0] += (cx(g.p[i]) - a[0]) * f; a[1] += (cy(g.p[i]) - a[1]) * f; pion(c, a[0], a[1], col(i), C.snap.tu === i && !C.snap.ov, t); }
          if (mur) { const r = non(mur); mural(c, mur.k, mur.t, r ? '#ff4a4a' : col(C.me), r ? 0.5 : 0.75); }
          // réserves de murs, chacun de son côté
          c.textBaseline = 'middle'; for (const i of [0, 1]) { const y = i === haut ? -M - 34 : W + M + 34, nb = g.r[i], pr = Math.min(26, (W - 330) / Math.max(1, nb)); for (let k = 0; k < nb; k++) brique(c, k * pr, y - 19, Math.min(14, pr - 3), 38, col(i), 1); c.font = '800 25px Bitter,serif'; c.textAlign = 'left'; c.fillStyle = '#ffeeda'; c.fillText(`${nb} mur${nb > 1 ? 's' : ''}`, nb * pr + 10, y); if (g.a && dd) { c.textAlign = 'right'; c.fillText(`Arrivée à ${dd[i][g.p[i]]} pas`, W, y); } }
          c.textBaseline = 'alphabetic';
          if ((nt -= dt) > 0 && note) { c.font = '800 28px Bitter,serif'; c.textAlign = 'center'; const l = c.measureText(note).width + 44; c.fillStyle = 'rgba(43,27,51,.94)'; U.rr(c, W / 2 - l / 2, W / 2 - 30, l, 60, 10); c.fill(); c.fillStyle = '#ffb35c'; c.fillText(note, W / 2, W / 2 + 10); }
        },
      };
    },
  });
})();
