/* Docteur Boulon : sortir les pièces d'un robot en panne sans toucher les bords. Tout le monde opère en même temps.
   Habillage : planche technique, crème, orange et bleu pétrole. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, W = 1000, H = 640;
  const PART = [['Pile', '🔋'], ['Boulon', '🔩'], ['Ampoule', '💡'], ['Ressort', '🌀'], ['Aimant', '🧲'], ['Engrenage', '⚙️'], ['Antenne', '📡'], ['Clé', '🔑'], ['Puce', '💾'], ['Trombone', '📎']];
  /** Chaque pièce est au fond d'un couloir sinueux qui mène au bord du robot. Même graine = mêmes couloirs pour tous. */
  function build(seed, n) { const r = U.seeded(seed), l = []; for (let i = 0; i < n; i++) { const left = i % 2 === 0, row = Math.floor(i / 2), rows = Math.ceil(n / 2), y0 = 60 + (row + 0.5) * (H - 120) / rows, a = Math.min(38, (H - 120) / rows * 0.3), k = 3 + Math.floor(r() * 3), p = []; for (let q = 0; q <= k; q++) { const x = 455 - q * (335 / k); p.push([left ? x : W - x, y0 + (q === 0 ? 0 : (q % 2 ? -1 : 1) * a * (0.5 + r() * 0.5))]); } l.push({ p, k: Math.floor(r() * PART.length) }); } const s = l.map((_, i) => i % PART.length); l.forEach((o, i) => { o.k = (s[i] + seed) % PART.length; }); return l; }
  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = U.clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
  const wid = { large: 25, moyenne: 19, fine: 14 };
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.seed = U.int(1, 1e6); this.d = P.map((_, i) => ({ g: [], l: c.buzzer, at: -9, end: false, w: U.rnd(3, 5), z: 0 })); }
    ok(i, n) { const d = this.d[i]; if (d.end || !Number.isInteger(n) || n < 0 || n >= this.cfg.objects || d.g.includes(n) || this.t - d.at < 0.8) return; d.at = this.t; d.g.push(n); this.sc[i] += 100 + (this.d.some((q, j) => j !== i && q.g.includes(n)) ? 0 : 20); this.ev('pick', 0, 0, i); this.say(`${this.P[i].name} extrait une pièce (${d.g.length}/${this.cfg.objects})`); if (d.g.length >= this.cfg.objects) { d.end = true; this.sc[i] += Math.round(Math.max(0, this.cfg.duration - this.t) * 2); this.say(`${this.P[i].name} a réparé son robot !`); } }
    bz(i) { const d = this.d[i]; if (d.end || this.t - d.z < 0.5) return; d.z = this.t; d.l--; this.sc[i] = Math.max(0, this.sc[i] - 20); this.ev('bad', 0, 0, i); if (d.l <= 0) { d.end = true; this.say(`${this.P[i].name} a grillé son robot`); } }
    input(i, a) { if (a.t === 'ok') this.ok(i, a.n); if (a.t === 'bz') this.bz(i); }
    step(dt) { const l = this.cfg.duration - this.t; this.info = `${Math.max(0, Math.ceil(l))} s`; this.d.forEach((d, i) => { if (this.P[i].out) d.end = true; if (d.end || !this.bot(i)) return; d.w -= dt; if (d.w <= 0) { d.w = U.rnd(4, 9) * [1.5, 1.1, 0.75][this.cfg.bot]; if (Math.random() < [0.4, 0.22, 0.08][this.cfg.bot]) this.bz(i); else for (let n = 0; n < this.cfg.objects; n++) if (!d.g.includes(n)) { this.ok(i, n); break; } } }); if (l <= 0 || this.d.every((d) => d.end)) this.finish(); }
    view(i) { return { s: this.seed, d: this.d.map((d) => [d.l, d.g.length, d.end ? 1 : 0]), g: (this.d[i] || this.d[0]).g, c: this.P.map((p) => p.m || 0) }; }
  }
  GM.engine('boulon', {
    create: (c, P) => new G(c, P), hud: 'left', perPlayer: true, cursor: 'none', pad: [24, 24, 50, 230],
    keys: 'Clique sur une pièce, garde le clic enfoncé et suis le couloir jusqu’au bac sans toucher les bords',
    theme: { bg: '#f4ecd8', fg: '#17404a', ac: '#ec6b2d', panel: 'rgba(255,253,245,.96)', font: "'Chakra Petch',sans-serif", gfont: 'Chakra+Petch:wght@500;700', rad: '10px' },
    client(C) {
      let L = null, sd = 0, hold = -1, v = null, bz = 0, t = 0, done = new Set(), px = 0, py = 0; const w = wid[C.cfg.tolerance];
      const inside = (o, x, y) => { let d = 1e9; for (let k = 1; k < o.p.length; k++) d = Math.min(d, segD(x, y, o.p[k - 1], o.p[k])); return d < w; };
      const track = (x, y) => { if (hold < 0) return; const o = L[hold], n = Math.max(1, Math.ceil(Math.hypot(x - px, y - py) / 5)), e = o.p[o.p.length - 1]; for (let k = 1; k <= n; k++) { const X = px + (x - px) * k / n, Y = py + (y - py) * k / n; if (Math.hypot(X - e[0], Y - e[1]) < w) { done.add(hold); C.send({ t: 'ok', n: hold }); hold = -1; return; } if (!inside(o, X, Y)) { hold = -1; bz = 0.5; C.send({ t: 'bz' }); return; } } px = x; py = y; };
      return {
        mouse: () => C.world(C.mx, C.my).map(Math.round),
        press(x, y) { if (!v || C.me < 0 || v.d[C.me][2] || C.snap.cd) return; L.forEach((o, i) => { if (!done.has(i) && Math.hypot(x - o.p[0][0], y - o.p[0][1]) < 26) { hold = i; px = o.p[0][0]; py = o.p[0][1]; track(x, y); } }); },
        moved(x, y) { track(x, y); }, release() { if (hold >= 0) { hold = -1; C.sfx('tick'); } },
        draw(c, ww, h, g, dt) {
          v = g; t += dt; bz = Math.max(0, bz - dt); if (sd !== g.s) { sd = g.s; L = build(g.s, C.cfg.objects); } g.g.forEach((n) => done.add(n)); c.fillStyle = '#f4ecd8'; c.fillRect(0, 0, ww, h); c.fillStyle = 'rgba(23,64,74,.13)'; for (let x = 0; x < ww; x += 26) for (let y = 0; y < h; y += 26) c.fillRect(x, y, 2, 2); C.fit(c, W, H); if (bz) c.translate(U.rnd(-9, 9) * bz, U.rnd(-9, 9) * bz);
          c.strokeStyle = '#17404a'; c.lineWidth = 6; const A = bz ? '#ff3b2f' : '#ec6b2d'; for (const s of [-1, 1]) { c.fillStyle = '#9fb8b5'; for (let k = 0; k < 4; k++) { U.rr(c, 500 + s * (395 + k * 20) - 13, 250 + k * 34, 26, 40, 10); c.fill(); c.stroke(); } } c.fillStyle = '#17404a'; c.fillRect(494, -14, 12, 34); c.fillStyle = A; U.circ(c, 500, -14, 13 + bz * 10); c.fill(); c.stroke();
          c.fillStyle = '#2f7f86'; U.rr(c, 135, 14, 730, H - 28, 70); c.fill(); c.stroke(); c.fillStyle = '#3c949b'; U.rr(c, 155, 32, 690, 40, 22); c.fill(); c.fillStyle = '#17404a'; for (const [x, y] of [[175, 95], [825, 95], [175, 545], [825, 545]]) { U.circ(c, x, y, 7); c.fill(); }
          c.fillStyle = '#f4ecd8'; U.rr(c, 462, 210, 76, 200, 30); c.fill(); c.stroke(); for (const s of [-1, 1]) { c.fillStyle = bz ? '#ff3b2f' : '#ffd166'; U.circ(c, 500 + s * 16, 262, 12); c.fill(); c.lineWidth = 4; c.stroke(); c.fillStyle = '#17404a'; U.circ(c, 500 + s * 16, 262, 4.5); c.fill(); } c.beginPath(); if (bz) { c.arc(500, 325, 16, 0, 7); } else { c.moveTo(482, 318); c.quadraticCurveTo(500, 334, 518, 318); } c.stroke(); c.lineWidth = 3; for (let k = 0; k < 4; k++) c.strokeRect(480 + k * 10, 350, 10, 22);
          L.forEach((o, i) => { const D = done.has(i), e = o.p[o.p.length - 1], line = (col, l) => { c.strokeStyle = col; c.lineWidth = l; c.lineJoin = c.lineCap = 'round'; c.beginPath(); o.p.forEach((q, k) => (k ? c.lineTo(...q) : c.moveTo(...q))); c.stroke(); }; line('#17404a', w * 2 + 9); line(D ? '#5c9a90' : hold === i ? '#fff7df' : '#f1d9a8', w * 2); c.fillStyle = D ? '#5c9a90' : '#ec6b2d'; U.circ(c, e[0], e[1], w + 5); c.fill(); c.strokeStyle = '#17404a'; c.lineWidth = 4; c.stroke(); c.fillStyle = '#fff'; c.font = '700 15px "Chakra Petch",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(D ? '✓' : 'BAC', e[0], e[1]); if (!D && hold !== i) { c.font = `${w * 1.5}px sans-serif`; c.fillText(PART[o.k][1], ...o.p[0]); if (hold < 0) { c.strokeStyle = `rgba(236,107,45,${0.5 + Math.sin(t * 5) * 0.4})`; c.lineWidth = 3; U.circ(c, o.p[0][0], o.p[0][1], w + 8); c.stroke(); } } });
          g.c.forEach((p, i) => { if (p && i !== C.me && !g.d[i][2]) { c.globalAlpha = 0.4; c.fillStyle = C.P[i].color; U.circ(c, p[0], p[1], 7); c.fill(); c.globalAlpha = 1; } });
          const [x, y] = C.world(C.mx, C.my); if (hold >= 0) { c.font = `${w * 1.4}px sans-serif`; c.fillText(PART[L[hold].k][1], x, y); } c.strokeStyle = '#17404a'; c.lineWidth = 5; c.beginPath(); const o = hold >= 0 ? 5 : 11; c.moveTo(x - 3, y); c.lineTo(x + 26 - o, y + 60); c.lineTo(x + 60, y + 130); c.moveTo(x + 3, y); c.lineTo(x + 30 + o, y + 55); c.lineTo(x + 60, y + 130); c.stroke(); c.fillStyle = '#ec6b2d'; U.circ(c, x, y, 3); c.fill();
          if (C.me >= 0) { c.fillStyle = '#17404a'; c.font = '700 22px "Chakra Petch",sans-serif'; const d = g.d[C.me]; c.fillText(d[2] ? (d[0] > 0 ? 'Robot réparé !' : 'Robot grillé…') : `Fusibles : ${'⚡'.repeat(d[0])}`, 500, H + 4); }
        },
      };
    },
  });
})();
