/* Raquettes : échange de balle en 1v1 ou 2v2. Habillage : court de tennis en terre battue vu de dessus. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, K = GM.K, W = 1000, H = 600;
  class G extends GM.Base {
    constructor(c, P) {
      super(c, P);
      this.pad = P.map((p, i) => { const mates = P.filter((q) => q.team === p.team), n = mates.indexOf(p); return { i, x: p.team ? W - 40 - n * 130 : 40 + n * 130, y: H / 2, h: mates.length > 1 ? 84 : 110, v: 0 }; });
      this.pts = [0, 0]; this.serve(Math.random() < 0.5 ? 1 : -1);
    }
    serve(d) { this.b = { x: W / 2, y: H / 2, vx: d * 420 * this.cfg.ballSpeed, vy: U.rnd(-160, 160) }; this.wait = 0.9; }
    step(dt) {
      const b = this.b, sp = 620;
      for (const p of this.pad) {
        const P = this.P[p.i]; let v = 0;
        if (P.out) continue;
        if (this.bot(p.i)) {
          const near = P.team ? b.vx > 0 : b.vx < 0, lv = this.cfg.bot;
          let ty = H / 2;
          if (near) { const t = Math.abs((p.x - b.x) / (b.vx || 1)); ty = b.y + (lv ? b.vy * t : 0); if (lv) { ty = Math.abs(ty) % (2 * H); if (ty > H) ty = 2 * H - ty; } ty += Math.sin(this.t * 1.7 + p.i * 2.6) * [70, 42, 24][lv] * Math.max(1, Math.hypot(b.vx, b.vy) / 800); }
          v = U.clamp((ty - p.y) * 6, -1, 1) * [0.5, 0.72, 0.95][lv];
          if (Math.abs(ty - p.y) < 8) v = 0;
        } else if (P.k & (K.U | K.D)) { v = U.dir(P.k & (K.U | K.D))[1]; P.m = null; } else if (P.m) v = U.clamp((P.m[1] - p.y) / 12, -1, 1);
        p.v = v * sp; p.y = U.clamp(p.y + p.v * dt, p.h / 2 + 8, H - p.h / 2 - 8);
      }
      if (this.wait > 0) { this.wait -= dt; return; }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y < 12 && b.vy < 0 || b.y > H - 12 && b.vy > 0) { b.vy *= -1; this.ev('tock', b.x, b.y); }
      for (const p of this.pad) {
        if (this.P[p.i].out) continue;
        const side = this.P[p.i].team ? 1 : -1;
        if (Math.sign(b.vx) === side && Math.abs(b.x - p.x) < 20 && Math.abs(b.y - p.y) < p.h / 2 + 10) {
          const s = Math.min(2300, Math.hypot(b.vx, b.vy) * 1.055), a = (b.y - p.y) / (p.h / 2) * 0.95;
          b.vx = -side * s * Math.cos(a); b.vy = s * Math.sin(a) + p.v * 0.15; b.x = p.x - side * 21; this.ev('pop', b.x, b.y);
        }
      }
      if (b.x < -20 || b.x > W + 20) {
        const t = b.x < 0 ? 1 : 0; this.pts[t]++;
        const l = this.P.findIndex((p) => p.team === t && !p.out); if (l >= 0) this.sc[l]++; this.ev('win', b.x, b.y);
        if (this.pts[t] >= this.cfg.score) this.finish(`${this.teams[t].n} : victoire ${Math.max(...this.pts)} à ${Math.min(...this.pts)} !`); else this.serve(t ? -1 : 1);
      }
    }
    view() { return { p: this.pad.map((p) => ({ i: p.i, x: p.x, y: U.r1(p.y), h: p.h })), b: { x: U.r1(this.b.x), y: U.r1(this.b.y) }, s: this.pts }; }
  }
  GM.engine('raquettes', {
    create: (c, P) => new G(c, P), wide: true, lerp: ['p', 'b'], jump: 300, pads: 'UD', hud: 'top', pad: [70, 20, 46, 20],
    keysT: '[▲ ▼] ou glisse le doigt pour bouger la raquette',
    keys: '{U}/{D} ou souris : bouger la raquette',
    theme: { bg: '#2f5d50', fg: '#fff7ea', ac: '#e8f25c', panel: 'rgba(24,52,45,.82)', font: "'Barlow Condensed',sans-serif", gfont: 'Barlow+Condensed:wght@500;700', rad: '4px' },
    client: (C) => { const tr = []; return {
      mouse: () => (C.my ? [0, Math.round(C.world(C.mx, C.my)[1])] : null),
      draw(c, w, h, v) {
        c.fillStyle = '#2f5d50'; c.fillRect(0, 0, w, h); C.fit(c, W, H);
        c.fillStyle = '#c8683d'; c.fillRect(-14, -14, W + 28, H + 28);
        c.fillStyle = 'rgba(80,25,8,.08)'; for (let i = 0; i < 10; i++) c.fillRect(i * 100, 0, 50, H);
        c.strokeStyle = '#fff2e2'; c.lineWidth = 5; c.strokeRect(0, 0, W, H); c.strokeRect(0, 75, W, H - 150); c.beginPath(); c.moveTo(250, 75); c.lineTo(250, H - 75); c.moveTo(750, 75); c.lineTo(750, H - 75); c.moveTo(250, H / 2); c.lineTo(750, H / 2); c.stroke();
        c.fillStyle = 'rgba(20,20,20,.35)'; c.fillRect(W / 2 - 2, 0, 12, H); c.fillStyle = '#f3efe6'; c.fillRect(W / 2 - 4, -14, 6, H + 28);
        c.font = '700 170px "Barlow Condensed",sans-serif'; c.textAlign = 'center'; c.fillStyle = 'rgba(255,242,226,.23)'; c.fillText(v.s[0], 375, 355); c.fillText(v.s[1], 625, 355);
        tr.push([v.b.x, v.b.y]); if (tr.length > 10) tr.shift();
        tr.forEach((q, i) => { c.fillStyle = `rgba(232,242,92,${i / 30})`; U.circ(c, q[0], q[1], 11); c.fill(); });
        for (const p of v.p) { const P = C.P[p.i], d = P.team ? 1 : -1; if (P.out) continue; c.fillStyle = 'rgba(40,10,0,.3)'; U.rr(c, p.x - 5, p.y - p.h / 2 + 8, 16, p.h, 8); c.fill(); c.fillStyle = '#5b3420'; U.rr(c, p.x + d * 4 - 5, p.y - 9, d * 34 > 0 ? 34 : 10, 18, 5); c.fill(); c.save(); c.translate(p.x, p.y); GM.Skins.raquette(c, GM.Skins.de('raquettes', P), C.col(p.i), p.h); c.restore(); U.rr(c, p.x - 9, p.y - p.h / 2, 18, p.h, 9); c.strokeStyle = '#fff'; c.lineWidth = p.i === C.me ? 4 : 1.5; c.stroke(); }
        c.fillStyle = 'rgba(40,10,0,.3)'; U.circ(c, v.b.x + 5, v.b.y + 8, 11); c.fill(); c.fillStyle = '#e8f25c'; U.circ(c, v.b.x, v.b.y, 12); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(v.b.x - 9, v.b.y, 9, -0.9, 0.9); c.stroke();
      } }; },
  });
})();
