/* Tape-Taupes : cliquer le plus vite possible. Habillage : potager, crayons de couleur. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, S = 130;
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.n = c.size; this.m = []; this.id = 0; this.nx = 0.5; this.lk = P.map(() => 0); }
    live(k, v) { if (k === 'size') { this.n = v; this.m = this.m.filter((m) => m.h < v * v); return true; } return false; }
    step(dt) {
      const left = this.cfg.duration - this.t; this.info = `${Math.max(0, Math.ceil(left))} s`; if (left <= 0) return this.finish();
      this.nx -= dt; this.lk = this.lk.map((v) => Math.max(0, v - dt));
      if (this.nx <= 0) { this.nx = U.rnd(0.35, 1.1) / this.cfg.rate; const free = []; for (let h = 0; h < this.n * this.n; h++) if (!this.m.some((m) => m.h === h)) free.push(h); if (free.length) { const gold = Math.random() * 100 < this.cfg.goldRate, life = (gold ? 0.95 : U.rnd(1.2, 2)) / Math.sqrt(this.cfg.rate); this.m.push({ id: ++this.id, h: U.pick(free), g: gold, t: 0, life, by: -1, b: this.P.map((_, i) => (this.bot(i) && Math.random() < [0.45, 0.7, 0.9][this.cfg.bot] ? U.rnd(0.35, 0.75) * [1.8, 1.25, 0.85][this.cfg.bot] : 99)) }); } }
      for (const m of this.m) { m.t += dt; if (m.by < 0) m.b.forEach((t, i) => { if (m.by < 0 && m.t > t && !this.P[i].out) this.whack(m, i); }); }
      this.m = this.m.filter((m) => (m.by >= 0 ? m.t < m.dt + 0.45 : m.t < m.life));
    }
    whack(m, i) { m.by = i; m.dt = m.t; this.sc[i] += m.g ? 3 : 1; this.ev(m.g ? 'pick' : 'pop', m.h % this.n * S + S / 2, Math.floor(m.h / this.n) * S + S / 2, i); }
    input(i, a) { if (this.lk[i] > 0.05) return; if (a.t === 'rate') { this.lk[i] = this.cfg.miss; return; } if (a.t !== 'tap') return; const m = this.m.find((q) => q.id === a.id && q.by < 0); if (m) this.whack(m, i); }
    view() { return { n: this.n, m: this.m.map((m) => [m.id, m.h, m.g ? 1 : 0, U.r2(m.t), U.r2(m.life), m.by]), c: this.P.map((p) => p.m || 0), k: this.lk.map(U.r1) }; }
  }
  GM.engine('taupes', {
    create: (c, P) => new G(c, P), hud: 'left', cursor: 'none', pad: [40, 30, 50, 230],
    keysT: 'Touche les taupes dès qu’elles sortent (dorée = 3 points). Un coup à côté te bloque un instant',
    keys: 'Clique sur les taupes dès qu’elles sortent (dorée = 3 points). Un coup à côté te bloque un instant',
    theme: { bg: '#9ccc65', fg: '#3b2a1a', ac: '#ef6c35', panel: 'rgba(255,252,235,.95)', font: "'Gochi Hand',cursive", gfont: 'Gochi+Hand', rad: '22px 14px 26px 12px' },
    client(C) {
      let v = null, hit = 0, pop = [], lk = 0;
      return {
        mouse: () => C.world(C.mx, C.my).map(Math.round),
        press(x, y) { if (!v || lk > 0 || C.me < 0 || C.snap.cd) return; hit = 0.16; for (const m of v.m) { if (m[5] >= 0) continue; const cx = m[1] % v.n * S + S / 2, cy = Math.floor(m[1] / v.n) * S + S / 2; if (Math.hypot(x - cx, y - cy) < 52) { C.send({ t: 'tap', id: m[0] }); return; } } if (C.cfg.miss > 0) { lk = C.cfg.miss; C.send({ t: 'rate' }); C.sfx('bad'); } },
        fx(e) { if (e.d !== undefined) pop.push([e.x, e.y, 0.7, C.col(e.d), e.s === 'pick' ? '+3' : '+1']); },
        draw(c, w, h, g, dt) {
          v = g; hit = Math.max(0, hit - dt); lk = Math.max(0, lk - dt); const Z = g.n * S; c.fillStyle = '#9ccc65'; c.fillRect(0, 0, w, h); const r = U.seeded(5); for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h; c.strokeStyle = ['#7cb342', '#aed581', '#689f38'][i % 3]; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 5, y - 12); c.moveTo(x, y); c.lineTo(x + 5, y - 13); c.stroke(); if (i % 13 === 0) { c.fillStyle = i % 2 ? '#fff' : '#ffd54f'; U.circ(c, x + 9, y - 6, 4); c.fill(); } }
          C.fit(c, Z, Z); c.strokeStyle = 'rgba(85,55,25,.25)'; c.lineWidth = 4; c.setLineDash([16, 10]); U.rr(c, -8, -8, Z + 16, Z + 16, 30); c.stroke(); c.setLineDash([]);
          for (let q = 0; q < g.n * g.n; q++) { const x = q % g.n * S + S / 2, y = Math.floor(q / g.n) * S + S / 2; c.fillStyle = '#8d5a34'; U.circ(c, x, y, 55); c.fill(); c.fillStyle = '#a87042'; for (let k = 0; k < 9; k++) { U.circ(c, x + Math.cos(k * 0.7 + q) * 50, y + Math.sin(k * 0.7 + q) * 50, 9); c.fill(); } c.fillStyle = '#3e2412'; U.circ(c, x, y, 42); c.fill(); }
          for (const [, q, gold, t, life, by] of g.m) {
            const x = q % g.n * S + S / 2, y = Math.floor(q / g.n) * S + S / 2, k = by >= 0 ? 0.92 : Math.min(1, t * 7, (life - t) * 7); if (k <= 0) continue; c.save(); c.translate(x, y); c.scale(k, by >= 0 ? k * 0.8 : k); const b = gold ? '#f4c542' : '#6d5a6e';
            c.fillStyle = gold ? '#d79b1d' : '#54455a'; U.circ(c, 0, 0, 40); c.fill(); c.fillStyle = b; U.circ(c, 0, -3, 36); c.fill(); c.fillStyle = '#f3a3a0'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 30, 17, 13, 9, s * 0.6, 0, 7); c.fill(); } c.fillStyle = gold ? '#ffe28a' : '#8d7a8e'; c.beginPath(); c.ellipse(0, 9, 19, 14, 0, 0, 7); c.fill(); c.fillStyle = '#ef6c7a'; U.circ(c, 0, 0, 8); c.fill(); c.strokeStyle = '#2a1c2a'; c.lineWidth = 3; c.fillStyle = '#2a1c2a';
            for (const s of [-1, 1]) if (by >= 0) { c.beginPath(); c.moveTo(s * 15 - 5, -17); c.lineTo(s * 15 + 5, -7); c.moveTo(s * 15 + 5, -17); c.lineTo(s * 15 - 5, -7); c.stroke(); } else { c.fillStyle = '#fff'; U.circ(c, s * 15, -12, 8); c.fill(); c.fillStyle = '#2a1c2a'; U.circ(c, s * 15, -11, 4); c.fill(); }
            c.fillStyle = '#fff'; c.fillRect(-5, 15, 10, 8); if (gold) { c.fillStyle = '#fff'; c.font = '20px sans-serif'; c.textAlign = 'center'; c.fillText('✦', 22, -22); } c.restore();
          }
          pop = pop.filter((p) => (p[2] -= dt) > 0); c.font = '40px "Gochi Hand",cursive'; c.textAlign = 'center'; for (const p of pop) { c.lineWidth = 7; c.strokeStyle = '#fff'; c.strokeText(p[4], p[0], p[1] - 40 + p[2] * 30); c.fillStyle = p[3]; c.fillText(p[4], p[0], p[1] - 40 + p[2] * 30); }
          g.c.forEach((p, i) => { if (p && i !== C.me) { c.save(); c.globalAlpha = 0.7; c.fillStyle = C.col(i); U.circ(c, p[0], p[1], 5); c.fill(); c.translate(p[0] + 12, p[1] + 5); c.rotate(0.25); c.scale(0.45, 0.45); GM.Skins.marteau(c, GM.Skins.de('marteaux', C.P[i]), C.col(i)); c.restore(); } });
          const [x, y] = C.world(C.mx, C.my); c.save(); c.translate(x + 26, y + 10); c.rotate(lk ? 1.5 + Math.sin(lk * 30) * 0.15 : hit ? -0.75 : 0.25); c.globalAlpha = lk ? 0.6 : 1; GM.Skins.marteau(c, GM.Skins.de('marteaux', C.P[C.me]), C.me >= 0 ? C.col(C.me) : '#ef6c35'); c.restore(); if (lk) { c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.arc(x, y, 26, 0, 7); c.stroke(); c.strokeStyle = '#d6402b'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, 26, -1.57, -1.57 + 6.283 * lk / C.cfg.miss); c.stroke(); c.font = '30px "Gochi Hand",cursive'; c.lineWidth = 6; c.strokeStyle = '#fff'; c.strokeText('Raté !', x, y - 38); c.fillStyle = '#d6402b'; c.fillText('Raté !', x, y - 38); }
        },
      };
    },
  });
})();
