/* Docteur barjo : sortir les pièces d'un robot en panne sans que la pièce touche les bords. Tout le monde opère en même temps.
   Habillage : planche technique, crème, orange et bleu pétrole. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, W = 1000, H = 640;
  // Contours tenant dans un cercle de rayon 1 : chaque sommet est une extrémité qui ne doit pas toucher le tunnel
  const poly = (n, r, a0) => Array.from({ length: n }, (_, k) => [Math.cos(k / n * 6.2832 + (a0 || 0)) * (Array.isArray(r) ? r[k % r.length] : r), Math.sin(k / n * 6.2832 + (a0 || 0)) * (Array.isArray(r) ? r[k % r.length] : r)]);
  const PART = [
    ['Pile', '#4cc38a', [[-0.9, -0.4], [0.7, -0.4], [0.7, -0.18], [0.95, -0.18], [0.95, 0.18], [0.7, 0.18], [0.7, 0.4], [-0.9, 0.4]]],
    ['Boulon', '#aeb9c4', [[-0.95, -0.25], [-0.72, -0.62], [-0.3, -0.62], [-0.3, -0.24], [0.95, -0.24], [0.95, 0.24], [-0.3, 0.24], [-0.3, 0.62], [-0.72, 0.62], [-0.95, 0.25]]],
    ['Ampoule', '#ffd166', [[-0.28, 0.95], [-0.28, 0.45], [-0.62, 0.1], [-0.7, -0.3], [-0.42, -0.78], [0, -0.95], [0.42, -0.78], [0.7, -0.3], [0.62, 0.1], [0.28, 0.45], [0.28, 0.95]]],
    ['Éclair', '#ff8a3d', [[0.2, -0.97], [-0.6, 0.12], [-0.1, 0.12], [-0.25, 0.96], [0.62, -0.22], [0.1, -0.22], [0.42, -0.9]]],
    ['Aimant', '#e4413a', [[-0.75, 0.65], [-0.75, -0.1], [-0.45, -0.72], [0, -0.92], [0.45, -0.72], [0.75, -0.1], [0.75, 0.65], [0.32, 0.65], [0.32, 0], [0, -0.42], [-0.32, 0], [-0.32, 0.65]]],
    ['Engrenage', '#8d7bc4', poly(16, [0.97, 0.97, 0.66, 0.66])],
    ['Antenne', '#6fb7e8', [[-0.1, 0.96], [-0.1, 0.05], [-0.85, -0.45], [-0.7, -0.68], [0, -0.22], [0.7, -0.68], [0.85, -0.45], [0.1, 0.05], [0.1, 0.96]]],
    ['Clé', '#c9d1d8', [[-0.92, -0.38], [-0.55, -0.3], [-0.55, 0.3], [-0.92, 0.38], [-0.45, 0.55], [-0.12, 0.2], [0.94, 0.2], [0.94, -0.2], [-0.12, -0.2], [-0.45, -0.55]]],
    ['Puce', '#3f5f6b', [[-0.68, -0.68], [0.68, -0.68], [0.68, 0.68], [-0.68, 0.68]]],
    ['Étoile de fixation', '#ffb703', poly(10, [0.98, 0.45], -1.57)],
  ];
  const LARGE = { large: [36, 15], moyenne: [31, 11], fine: [27, 7.5] }; // demi-largeur du tunnel, jeu laissé autour de la pièce
  /** Un tunnel est une courbe lisse. La pièce tient dans un cercle plus petit que le tunnel : le passage au centre est donc toujours possible. */
  function build(seed, n, tol) {
    const r = U.seeded(seed), l = [], rows = Math.ceil(n / 2), rh = (H - 90) / rows, w = Math.min(LARGE[tol][0], rh * 0.24), jeu = LARGE[tol][1] * w / LARGE[tol][0];
    for (let i = 0; i < n; i++) {
      const left = i % 2 === 0, y0 = 45 + (Math.floor(i / 2) + 0.5) * rh, A = Math.min(74, rh / 2 - w - 5), L = 318, k = Math.min(3.1, L * Math.sqrt(1 / (A * w * 0.8)) / 6.2832), s = r() < 0.5 ? 1 : -1, f = 0.82 + r() * 0.18, g = r() * 0.35, p = [];
      for (let q = 0; q <= 90; q++) { const t = q / 90, x = 452 - t * L + Math.sin(t * 6.2832 * k) * Math.min(16, A * 0.3), y = y0 + s * A * f * Math.min(1, t * 5) * (Math.sin(t * 6.2832 * k) * (1 - g) + Math.sin(t * 6.2832 * k * 0.5 + 0.6) * g); p.push([left ? x : W - x, y]); }
      l.push({ p, w, r: w - jeu, a: r() * 6.2832, k: (i + seed) % PART.length });
    }
    return l;
  }
  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = U.clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
  const bout = (o, q) => { const c = Math.cos(o.a), s = Math.sin(o.a); return [(q[0] * c - q[1] * s) * o.r, (q[0] * s + q[1] * c) * o.r]; };
  /** Marge entre l'extrémité la plus proche et le bord (négative : ça touche). */
  const marge = (o, x, y) => { let m = 99; for (const q of PART[o.k][2]) { const [a, b] = bout(o, q); let d = 1e9; for (let k = 1; k < o.p.length; k++) d = Math.min(d, segD(x + a, y + b, o.p[k - 1], o.p[k])); m = Math.min(m, o.w - d); } return m; };
  GM.barjo = { build, marge, PART };
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.seed = U.int(1, 1e6); this.d = P.map(() => ({ g: [], l: c.buzzer, at: -9, end: false, w: U.rnd(3, 5), z: 0 })); }
    ok(i, n) { const d = this.d[i]; if (d.end || !Number.isInteger(n) || n < 0 || n >= this.cfg.objects || d.g.includes(n) || this.t - d.at < 0.8) return; d.at = this.t; d.g.push(n); this.sc[i] += 100 + (this.d.some((q, j) => j !== i && q.g.includes(n)) ? 0 : 20); this.ev('pick', 0, 0, i); this.say(`${this.P[i].name} extrait une pièce (${d.g.length}/${this.cfg.objects})`); if (d.g.length >= this.cfg.objects) { d.end = true; this.sc[i] += Math.round(Math.max(0, this.cfg.duration - this.t) * 2); this.say(`${this.P[i].name} a réparé son robot !`); } }
    bz(i) { const d = this.d[i]; if (d.end || this.t - d.z < 0.5) return; d.z = this.t; d.l--; this.sc[i] = Math.max(0, this.sc[i] - 20); this.ev('bad', 0, 0, i); if (d.l <= 0) { d.end = true; this.say(`${this.P[i].name} a grillé son robot`); } }
    input(i, a) { if (a.t === 'ok') this.ok(i, a.n); if (a.t === 'bz') this.bz(i); }
    step(dt) { const l = this.cfg.duration - this.t; this.info = `${Math.max(0, Math.ceil(l))} s`; this.d.forEach((d, i) => { if (this.P[i].out) d.end = true; if (d.end || !this.bot(i)) return; d.w -= dt; if (d.w <= 0) { d.w = U.rnd(5, 11) * [1.5, 1.1, 0.75][this.cfg.bot]; if (Math.random() < [0.4, 0.22, 0.08][this.cfg.bot]) this.bz(i); else for (let n = 0; n < this.cfg.objects; n++) if (!d.g.includes(n)) { this.ok(i, n); break; } } }); if (l <= 0 || this.d.every((d) => d.end)) this.finish(); }
    view(i) { return { s: this.seed, d: this.d.map((d) => [d.l, d.g.length, d.end ? 1 : 0]), g: (this.d[i] || this.d[0]).g, c: this.P.map((p) => p.m || 0) }; }
  }
  GM.engine('boulon', {
    create: (c, P) => new G(c, P), hud: 'left', perPlayer: true, cursor: 'none', pad: [24, 24, 50, 230], board: ['objects', 'tolerance'],
    keysT: 'Pose le doigt sur une pièce et suis le tunnel jusqu’au bac sans lever le doigt : aucune pointe ne doit toucher les bords',
    keys: 'Attrape une pièce, garde le clic enfoncé et suis le tunnel jusqu’au bac : aucune pointe de la pièce ne doit toucher les bords',
    theme: { bg: '#f4ecd8', fg: '#17404a', ac: '#ec6b2d', panel: 'rgba(255,253,245,.96)', font: "'Chakra Petch',sans-serif", gfont: 'Chakra+Petch:wght@500;700', rad: '10px' },
    client(C) {
      let L = null, sd = 0, hold = -1, v = null, bz = 0, t = 0, px = 0, py = 0, gx = 0, gy = 0, mg = 99; const done = new Set();
      /** La pièce suit le mouvement de la main depuis l'endroit où on l'a attrapée. */
      const track = (x, y) => { if (hold < 0) return; x += gx; y += gy; const o = L[hold], n = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / 4)), e = o.p[o.p.length - 1]; for (let k = 1; k <= n; k++) { const X = px + (x - px) * k / n, Y = py + (y - py) * k / n; if (Math.hypot(X - e[0], Y - e[1]) < o.w * 0.8) { done.add(hold); C.send({ t: 'ok', n: hold }); hold = -1; return; } mg = marge(o, X, Y); if (mg < 0) { hold = -1; bz = 0.5; C.send({ t: 'bz' }); return; } } px = x; py = y; };
      const piece = (c, o, x, y, s, al) => { c.save(); c.translate(x, y); c.rotate(o.a); c.scale(s, s); c.globalAlpha = al || 1; const P = PART[o.k]; c.beginPath(); P[2].forEach((q, k) => (k ? c.lineTo(q[0] * o.r, q[1] * o.r) : c.moveTo(q[0] * o.r, q[1] * o.r))); c.closePath(); c.fillStyle = P[1]; c.fill(); c.strokeStyle = '#17404a'; c.lineWidth = 2; c.lineJoin = 'miter'; c.stroke(); c.fillStyle = 'rgba(255,255,255,.4)'; U.circ(c, 0, 0, o.r * 0.16); c.fill(); c.restore(); };
      return {
        mouse: () => C.world(C.mx, C.my).map(Math.round),
        press(x, y) { if (!v || !L || C.me < 0 || v.d[C.me][2] || C.snap.cd) return; let b = -1, bd = C.touch ? 60 : 34; L.forEach((o, i) => { const d = Math.hypot(x - o.p[0][0], y - o.p[0][1]); if (!done.has(i) && d < bd) { bd = d; b = i; } }); if (b >= 0) { hold = b; [px, py] = L[b].p[0]; gx = px - x; gy = py - y; mg = 9; } },
        moved(x, y) { track(x, y); }, release() { if (hold >= 0) { hold = -1; C.sfx('tick'); } },
        draw(c, ww, h, g, dt) {
          v = g; t += dt; bz = Math.max(0, bz - dt); if (sd !== g.s) { sd = g.s; L = build(g.s, C.cfg.objects, C.cfg.tolerance); done.clear(); hold = -1; } g.g.forEach((n) => done.add(n)); c.fillStyle = '#f4ecd8'; c.fillRect(0, 0, ww, h); c.fillStyle = 'rgba(23,64,74,.13)'; for (let x = 0; x < ww; x += 26) for (let y = 0; y < h; y += 26) c.fillRect(x, y, 2, 2); C.fit(c, W, H); if (bz) c.translate(U.rnd(-9, 9) * bz, U.rnd(-9, 9) * bz);
          c.strokeStyle = '#17404a'; c.lineWidth = 6; const A = bz ? '#ff3b2f' : '#ec6b2d'; for (const s of [-1, 1]) { c.fillStyle = '#9fb8b5'; for (let k = 0; k < 4; k++) { U.rr(c, 500 + s * (425 + k * 18) - 13, 250 + k * 34, 26, 40, 10); c.fill(); c.stroke(); } } c.fillStyle = '#17404a'; c.fillRect(494, -14, 12, 34); c.fillStyle = A; U.circ(c, 500, -14, 13 + bz * 10); c.fill(); c.stroke();
          c.fillStyle = '#2f7f86'; U.rr(c, 90, 14, 820, H - 28, 70); c.fill(); c.stroke();
          c.fillStyle = '#f4ecd8'; U.rr(c, 466, 24, 68, 116, 26); c.fill(); c.stroke(); for (const s of [-1, 1]) { c.fillStyle = bz ? '#ff3b2f' : '#ffd166'; U.circ(c, 500 + s * 15, 62, 11); c.fill(); c.lineWidth = 4; c.stroke(); c.fillStyle = '#17404a'; U.circ(c, 500 + s * 15, 62, 4); c.fill(); } c.beginPath(); if (bz) c.arc(500, 108, 12, 0, 7); else { c.moveTo(484, 102); c.quadraticCurveTo(500, 118, 516, 102); } c.stroke();
          L.forEach((o, i) => { const D = done.has(i), e = o.p[o.p.length - 1], w = o.w, line = (col, l) => { c.strokeStyle = col; c.lineWidth = l; c.lineJoin = c.lineCap = 'round'; c.beginPath(); o.p.forEach((q, k) => (k ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); }; line('#17404a', w * 2 + 9); line(D ? '#5c9a90' : hold === i ? '#fff7df' : '#f1d9a8', w * 2); c.fillStyle = D ? '#5c9a90' : '#ec6b2d'; U.circ(c, e[0], e[1], w * 0.8); c.fill(); c.strokeStyle = '#17404a'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#fff'; c.font = '700 14px "Chakra Petch",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(D ? '✓' : 'BAC', e[0], e[1]); if (!D && hold !== i) { piece(c, o, ...o.p[0], 1); if (hold < 0) { c.strokeStyle = `rgba(236,107,45,${0.5 + Math.sin(t * 5) * 0.4})`; c.lineWidth = 3; U.circ(c, o.p[0][0], o.p[0][1], w - 2); c.stroke(); } } });
          g.c.forEach((p, i) => { if (p && i !== C.me && !g.d[i][2]) { c.globalAlpha = 0.4; c.fillStyle = C.P[i].color; U.circ(c, p[0], p[1], 7); c.fill(); c.globalAlpha = 1; } });
          let [x, y] = C.world(C.mx, C.my); if (hold >= 0) { const o = L[hold]; x = px; y = py; piece(c, o, x, y, 1); for (const q of PART[o.k][2]) { const [a, b] = bout(o, q); c.fillStyle = mg < 3 ? '#ff2d1f' : mg < 7 ? '#ffae00' : '#fff'; U.circ(c, x + a, y + b, 2.4); c.fill(); } }
          c.strokeStyle = '#17404a'; c.lineWidth = 4; const o = hold >= 0 ? 4 : 11; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x + 26 - o, y + 60); c.lineTo(x + 60, y + 130); c.moveTo(x + 3, y); c.lineTo(x + 30 + o, y + 55); c.lineTo(x + 60, y + 130); c.globalAlpha = hold >= 0 ? 0.55 : 1; c.stroke(); c.globalAlpha = 1;
          if (C.me >= 0) { c.fillStyle = '#17404a'; c.textAlign = 'center'; c.font = '700 22px "Chakra Petch",sans-serif'; const d = g.d[C.me]; c.fillText(d[2] ? (d[0] > 0 ? 'Robot réparé !' : 'Robot grillé…') : `Fusibles : ${'⚡'.repeat(d[0])}`, 500, H + 4); }
        },
      };
    },
  });
})();
