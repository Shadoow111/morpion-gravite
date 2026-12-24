/* Air hockey 1v1 / 2v2. Habillage : table de bar des années 70, bois et crème. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, W = 1100, H = 580, R = 38, PR = 24, GO = 105;
  const home = (p, P) => { const m = P.filter((q) => q.team === p.team), n = m.indexOf(p), y = m.length > 1 ? H * (n ? 0.7 : 0.3) : H / 2; return [p.team ? W - 150 : 150, y]; };
  const bound = (t, x, y) => [U.clamp(x, t ? W / 2 + R : R, t ? W - R : W / 2 - R), U.clamp(y, R, H - R)];
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.m = P.map((p, i) => { const h = home(p, P); return { i, x: h[0], y: h[1], vx: 0, vy: 0 }; }); this.pts = [0, 0]; this.reset(0); }
    reset(t) { this.b = { x: W / 2 + (t ? 90 : -90), y: H / 2, vx: 0, vy: 0 }; this.idle = 0; this.since = 0; this.an = [W / 2, H / 2]; }
    step(dt) {
      const b = this.b, S = this.cfg.puckSpeed;
      for (const m of this.m) {
        const P = this.P[m.i]; if (P.out) continue;
        let tx = m.x, ty = m.y, max = 2200;
        if (this.bot(m.i)) {
          const t = P.team, h = home(P, this.P), lv = this.cfg.bot; max = [420, 640, 860][lv];
          const mine = t ? b.x > W / 2 - 20 : b.x < W / 2 + 20, behind = t ? b.x < m.x - 10 : b.x > m.x + 10;
          const mates = this.m.filter((q) => this.P[q.i].team === t && !this.P[q.i].out).sort((q, r) => Math.hypot(q.x - b.x, q.y - b.y) - Math.hypot(r.x - b.x, r.y - b.y));
          if (mine && mates[0] === m) { if (behind) { tx = b.x; ty = b.y + Math.sin(this.t * 3) * [28, 24, 20][lv]; } else { tx = t ? W - 50 : 50; ty = b.y < H / 2 ? b.y + 90 : b.y - 90; } } else { tx = h[0]; ty = U.clamp(b.y, H / 2 - 110, H / 2 + 110) * 0.8 + h[1] * 0.2; }
        } else if (P.m) [tx, ty] = P.m;
        [tx, ty] = bound(P.team, tx, ty);
        let dx = tx - m.x, dy = ty - m.y; const d = Math.hypot(dx, dy), l = Math.min(d, max * dt); if (d > 0.01) { dx *= l / d; dy *= l / d; }
        m.x += dx; m.y += dy; m.vx = m.vx * 0.6 + dx / dt * 0.4; m.vy = m.vy * 0.6 + dy / dt * 0.4;
      }
      for (let n = 0; n < 3; n++) {
        const q = dt / 3; b.x += b.vx * q; b.y += b.vy * q;
        if (b.y < PR) { b.y = PR; b.vy = Math.abs(b.vy) * 0.95; this.ev('tock', b.x, b.y); } if (b.y > H - PR) { b.y = H - PR; b.vy = -Math.abs(b.vy) * 0.95; this.ev('tock', b.x, b.y); }
        const gate = Math.abs(b.y - H / 2) < GO - PR * 0.6;
        if (!gate) { if (b.x < PR) { b.x = PR; b.vx = Math.abs(b.vx) * 0.95; this.ev('tock', b.x, b.y); } if (b.x > W - PR) { b.x = W - PR; b.vx = -Math.abs(b.vx) * 0.95; this.ev('tock', b.x, b.y); } }
        for (const m of this.m) {
          if (this.P[m.i].out) continue;
          const dx = b.x - m.x, dy = b.y - m.y, d = Math.hypot(dx, dy) || 1;
          if (d < R + PR) { const nx = dx / d, ny = dy / d; b.x = m.x + nx * (R + PR); b.y = m.y + ny * (R + PR); const rv = (b.vx - m.vx) * nx + (b.vy - m.vy) * ny; if (rv < 0) { b.vx -= 1.75 * rv * nx; b.vy -= 1.75 * rv * ny; this.last = m.i; this.ev('hit', b.x, b.y); } }
        }
      }
      const s = Math.hypot(b.vx, b.vy), mx = 1500 * S * (1 + this.since / 45); if (s > mx) { b.vx *= mx / s; b.vy *= mx / s; }
      const f = Math.pow(0.78, dt); b.vx *= f; b.vy *= f;
      // Palet immobile hors de portée : on le remet en jeu
      this.since += dt; if (Math.hypot(b.x - this.an[0], b.y - this.an[1]) > 90) { this.an = [b.x, b.y]; this.idle = 0; } else if (s > 0) this.idle += dt; if (this.idle > 6) this.reset(b.x > W / 2 ? 0 : 1);
      if (b.x < -PR || b.x > W + PR) {
        const t = b.x < 0 ? 1 : 0; this.pts[t]++; const l = this.last != null && this.P[this.last].team === t ? this.last : this.P.findIndex((p) => p.team === t); if (l >= 0) this.sc[l]++;
        this.ev('win', b.x, b.y); this.say(`But pour ${this.teams[t].n} !`);
        if (this.pts[t] >= this.cfg.score) this.finish(`${this.teams[t].n} : victoire ${Math.max(...this.pts)} à ${Math.min(...this.pts)} !`); else this.reset(1 - t);
      }
    }
    view() { return { p: this.m.map((m) => ({ i: m.i, x: U.r1(m.x), y: U.r1(m.y) })), b: { x: U.r1(this.b.x), y: U.r1(this.b.y) }, s: this.pts }; }
  }
  GM.engine('hockey', {
    create: (c, P) => new G(c, P), wide: true, lerp: ['p', 'b'], jump: 400, hud: 'top', pad: [84, 40, 56, 40], cursor: 'none',
    keysT: 'Glisse le doigt pour déplacer ton maillet',
    keys: 'Souris ou doigt : déplacer ton maillet',
    theme: { bg: '#3a2418', fg: '#fdf0d5', ac: '#f2a541', panel: 'rgba(58,28,14,.88)', font: "'Righteous',sans-serif", gfont: 'Righteous', rad: '14px' },
    client: (C) => ({
      mouse: () => { if (!C.mx && !C.my) return null; const [x, y] = C.world(C.mx, C.my); return bound(C.P[C.me].team, x, y).map(Math.round); },
      draw(c, w, h, v) {
        c.fillStyle = '#3a2418'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,200,130,.05)'; for (let i = 0; i < h; i += 14) c.fillRect(0, i, w, 3 + (i % 5));
        C.fit(c, W, H);
        c.fillStyle = '#7a4524'; U.rr(c, -34, -34, W + 68, H + 68, 60); c.fill(); c.fillStyle = '#a9652f'; U.rr(c, -26, -26, W + 52, H + 52, 52); c.fill();
        c.fillStyle = '#fdf0d5'; U.rr(c, 0, 0, W, H, 34); c.fill();
        const [A, B] = C.cfg.teams; c.save(); U.rr(c, 0, 0, W, H, 34); c.clip();
        [70, 130, 190].forEach((r, k) => { c.lineWidth = 34; c.globalAlpha = 0.75 - k * 0.18; c.strokeStyle = A.c; U.circ(c, 0, H / 2, r + 60); c.stroke(); c.strokeStyle = B.c; U.circ(c, W, H / 2, r + 60); c.stroke(); });
        c.globalAlpha = 1; c.fillStyle = 'rgba(90,50,20,.13)'; for (let x = 28; x < W; x += 36) for (let y = 28; y < H; y += 36) c.fillRect(x, y, 3, 3);
        c.strokeStyle = '#7a4524'; c.lineWidth = 6; c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.stroke(); c.fillStyle = '#fdf0d5'; U.circ(c, W / 2, H / 2, 80); c.fill(); c.stroke(); c.restore();
        c.fillStyle = '#7a4524'; c.font = '56px Righteous,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(`${v.s[0]}·${v.s[1]}`, W / 2, H / 2 + 3);
        c.fillStyle = '#1d110a'; U.rr(c, -30, H / 2 - GO, 30, GO * 2, 8); c.fill(); U.rr(c, W, H / 2 - GO, 30, GO * 2, 8); c.fill();
        c.fillStyle = 'rgba(60,30,10,.3)'; U.circ(c, v.b.x + 4, v.b.y + 6, PR); c.fill(); c.fillStyle = '#2a2a33'; U.circ(c, v.b.x, v.b.y, PR); c.fill(); c.strokeStyle = '#f2a541'; c.lineWidth = 4; U.circ(c, v.b.x, v.b.y, PR - 7); c.stroke();
        for (const m of v.p) { const P = C.P[m.i]; if (P.out) continue; let { x, y } = m; if (m.i === C.me && (C.mx || C.my)) { const q = bound(P.team, ...C.world(C.mx, C.my)); x = x * 0.35 + q[0] * 0.65; y = y * 0.35 + q[1] * 0.65; }
          c.fillStyle = 'rgba(60,30,10,.3)'; U.circ(c, x + 6, y + 9, R); c.fill(); c.fillStyle = U.shade(P.color, -0.25); U.circ(c, x, y, R); c.fill(); c.fillStyle = P.color; U.circ(c, x, y, R - 7); c.fill(); c.fillStyle = U.shade(P.color, 0.35); U.circ(c, x, y - 2, 15); c.fill(); if (m.i === C.me) { c.strokeStyle = '#fff'; c.lineWidth = 3; U.circ(c, x, y, R); c.stroke(); } c.font = '16px sans-serif'; c.fillText(P.skin || '', x, y); }
      } }),
  });
})();
