/* Foot de Poche : ballon, bandes et mêlées, vu de dessus. Habillage : baby-foot, feutrine et bois peint. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, K = GM.K, W = 1240, H = 660, B = 115, R = 22, RB = 13;
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.ko(0); }
    ko(t) { const n = [0, 0], tot = [0, 1].map((k) => this.P.filter((p) => p.team === k && !p.out).length); this.s = this.P.map((p, i) => { const k = n[p.team]++, d = p.team ? -1 : 1; return { i, x: W / 2 - d * (170 + (k % 3) * 130), y: H * (k + 1) / ((tot[p.team] || 1) + 1), vx: 0, vy: 0, k: 0, cd: 0, of: U.rnd(-40, 40) }; }); this.b = { x: W / 2, y: H / 2, vx: 0, vy: 0 }; this.w8 = t; this.last = -1; this.idle = 0; }
    kick(s) { const b = this.b, dx = b.x - s.x, dy = b.y - s.y, d = Math.hypot(dx, dy); s.cd = 0.25; if (d > R + RB + 11) return; const p = 640 * this.cfg.power, e = this.bot(s.i) ? U.rnd(-1, 1) * [0.4, 0.28, 0.16][this.cfg.bot] : 0, a = Math.atan2(dy, dx) + e; b.vx = b.vx * 0.3 + Math.cos(a) * p; b.vy = b.vy * 0.3 + Math.sin(a) * p; this.last = s.i; this.ev('tock', b.x, b.y); }
    think(s) {
      const b = this.b, lv = this.cfg.bot, d = this.P[s.i].team ? -1 : 1, gx = d > 0 ? W : 0, own = d > 0 ? 0 : W, px = b.x + b.vx * 0.18 * lv, py = b.y + b.vy * 0.18 * lv; const mates = this.s.filter((o) => this.P[o.i].team === this.P[s.i].team && !this.P[o.i].out).sort((a, c) => Math.hypot(a.x - px, a.y - py) + (a.x * d > px * d ? 130 : 0) - Math.hypot(c.x - px, c.y - py) - (c.x * d > px * d ? 130 : 0)); const rk = mates.indexOf(s); let tx, ty;
      if (rk === 0) { const a = Math.atan2(H / 2 + s.of - py, gx - px); tx = px - Math.cos(a) * 30; ty = py - Math.sin(a) * 30; if ((s.x - px) * d > 0) { ty = py + (s.y > py ? 62 : -62); if (ty < R || ty > H - R) ty = py + (s.y > py ? -62 : 62); tx = px - d * 70; } } else if (rk === mates.length - 1) { tx = own + d * 95; ty = H / 2 + (b.y - H / 2) * 0.35; } else { tx = b.x + d * (rk % 2 ? 190 : -190); ty = H / 2 + (rk % 2 ? -1 : 1) * 170; }
      if (rk === 0 && (s.x - px) * d <= 0 && (b.y < 60 || b.y > H - 60)) { ty = b.y < 60 ? R : H - R; tx = b.x - d * 22; } tx = U.clamp(tx, R, W - R); ty = U.clamp(ty, R, H - R); const near = Math.hypot(b.x - s.x, b.y - s.y) < R + RB + 10, al = Math.abs(U.dang(Math.atan2(b.y - s.y, b.x - s.x), Math.atan2(H / 2 - b.y, gx - b.x))); if (near && s.cd <= 0 && Math.random() < 0.2 && (al < [0.9, 0.55, 0.35][lv] || this.idle > 0.8 || ((b.x - s.x) * d > 12 && this.s.some((o) => this.P[o.i].team !== this.P[s.i].team && Math.hypot(o.x - b.x, o.y - b.y) < 70)) || Math.abs(b.x - own) < 190)) this.kick(s); const D = Math.hypot(tx - s.x, ty - s.y); return D < 7 ? [0, 0] : [(tx - s.x) / D, (ty - s.y) / D];
    }
    step(dt) {
      const left = this.cfg.duration - this.t; this.info = left > 0 ? `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} · ${this.cfg.goals} buts` : 'But en or !'; if ((left <= 0 && this.teamSum(0) !== this.teamSum(1)) || left < -60) return this.finish(); if (this.w8 > 0) { this.w8 -= dt; return; }
      const b = this.b; for (const s of this.s) { const P = this.P[s.i]; if (P.out) { s.x = -500; continue; } s.cd = Math.max(0, s.cd - dt); let [dx, dy] = U.dir(P.k); if (this.bot(s.i)) [dx, dy] = this.think(s); else if (P.k & K.F && s.cd <= 0) this.kick(s); const m = 255 * (this.bot(s.i) ? [0.8, 0.95, 1.04][this.cfg.bot] : 1), e = 1 - Math.exp(-5.5 * dt); s.vx += (dx * m - s.vx) * e; s.vy += (dy * m - s.vy) * e; s.x = U.clamp(s.x + s.vx * dt, R, W - R); s.y = U.clamp(s.y + s.vy * dt, R, H - R); }
      for (let i = 0; i < this.s.length; i++) for (let j = 0; j < i; j++) { const a = this.s[i], c = this.s[j], X = a.x - c.x, Y = a.y - c.y, d = Math.hypot(X, Y) || 1; if (d < R * 2) { const p = (R * 2 - d) / 2; a.x += X / d * p; a.y += Y / d * p; c.x -= X / d * p; c.y -= Y / d * p; } }
      this.idle = Math.hypot(b.vx, b.vy) < 70 ? this.idle + dt : 0; if (this.idle > 3.5) { this.idle = 0; const a = U.rnd(0, 6.283); b.vx = (W / 2 - b.x) * 0.6 + Math.cos(a) * 420; b.vy = (H / 2 - b.y) * 0.6 + Math.sin(a) * 420; }
      const m = 80, sl = 620 * dt, gm = Math.abs(b.y - H / 2) < B; /* bords inclinés */ if (b.y < m) b.vy += sl * (1 - b.y / m); if (b.y > H - m) b.vy -= sl * (1 - (H - b.y) / m); if (!gm && b.x < m) b.vx += sl * (1 - b.x / m); if (!gm && b.x > W - m) b.vx -= sl * (1 - (W - b.x) / m); const fr = Math.exp(-0.75 * dt); b.vx *= fr; b.vy *= fr; const v = Math.hypot(b.vx, b.vy); if (v > 1000) { b.vx *= 1000 / v; b.vy *= 1000 / v; }
      for (let q = 0; q < 2; q++) {
        b.x += b.vx * dt / 2; b.y += b.vy * dt / 2; const g = Math.abs(b.y - H / 2) < B - 4; if (b.y < RB) { b.y = RB; b.vy = Math.abs(b.vy) * 0.8; } if (b.y > H - RB) { b.y = H - RB; b.vy = -Math.abs(b.vy) * 0.8; }
        if (!g) { if (b.x < RB) { b.x = RB; b.vx = Math.abs(b.vx) * 0.8; } if (b.x > W - RB) { b.x = W - RB; b.vx = -Math.abs(b.vx) * 0.8; } } else if (b.x < -RB || b.x > W + RB) { const t = b.x < 0 ? 1 : 0; return this.goal(t); }
        for (const s of this.s) { const X = b.x - s.x, Y = b.y - s.y, d = Math.hypot(X, Y) || 1; if (d < R + RB) { const nx = X / d, ny = Y / d; b.x = s.x + nx * (R + RB); b.y = s.y + ny * (R + RB); const r = (b.vx - s.vx) * nx + (b.vy - s.vy) * ny; if (r < 0) { b.vx -= 1.45 * r * nx; b.vy -= 1.45 * r * ny; this.last = s.i; } } }
      }
    }
    goal(t) { let i = this.last; const own = i < 0 || this.P[i].team !== t; if (own) i = this.P.findIndex((p) => p.team === t && !p.out); if (i < 0) i = this.P.findIndex((p) => p.team === t); this.sc[i]++; this.ev('win', this.b.x, this.b.y); this.say(own ? `But contre son camp ! ${this.teams[t].n} marque` : `But de ${this.P[i].name} pour ${this.teams[t].n} !`); if (this.teamSum(t) >= this.cfg.goals) return this.finish(); this.ko(1.8); }
    view() { return { p: this.s.map((s) => ({ i: s.i, x: U.r1(s.x), y: U.r1(s.y), k: s.cd > 0 ? 1 : 0 })), b: { i: 0, x: U.r1(this.b.x), y: U.r1(this.b.y) } }; }
  }
  GM.engine('foot', {
    create: (c, P) => new G(c, P), lerp: ['p', 'b'], jump: 170, hud: 'top', pads: 'UDLRF', tlabel: { F: 'Tirer' }, wide: true, hz: 30,
    keys: '{MOVE} : courir. {F} : tirer quand le ballon est contre toi',
    theme: { bg: '#1d4d3a', fg: '#fff8e7', ac: '#ffcb47', panel: 'rgba(18,42,33,.9)', font: "'Saira Condensed',sans-serif", gfont: 'Saira+Condensed:wght@600', rad: '4px' },
    client(C) {
      const tr = []; let a = 0, ox = 0, oy = 0;
      return { draw(c, w, h, g) {
        const T = C.cfg.teams; c.fillStyle = '#6b3f22'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < h; y += 26) c.fillRect(0, y, w, 2); C.fit(c, W + 130, H + 40); c.translate(65, 20);
        c.fillStyle = '#3c2212'; U.rr(c, -62, -20, W + 124, H + 40, 26); c.fill(); for (let x = 0; x < 10; x++) { c.fillStyle = x % 2 ? '#2f8f5b' : '#35995f'; c.fillRect(x * W / 10, 0, W / 10 + 1, H); }
        c.strokeStyle = 'rgba(255,248,231,.85)'; c.lineWidth = 4; c.strokeRect(2, 2, W - 4, H - 4); c.beginPath(); c.moveTo(W / 2, 0); c.lineTo(W / 2, H); c.stroke(); U.circ(c, W / 2, H / 2, 85); c.stroke(); c.strokeRect(2, H / 2 - 175, 130, 350); c.strokeRect(W - 132, H / 2 - 175, 130, 350);
        for (const [x, t] of [[-48, 0], [W, 1]]) { c.fillStyle = U.shade(T[t].c, -0.45); c.fillRect(x, H / 2 - B, 48, B * 2); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; for (let k = 0; k < 14; k++) { c.beginPath(); c.moveTo(x, H / 2 - B + k * 17); c.lineTo(x + 48, H / 2 - B + k * 17); c.stroke(); } for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(x + k * 12, H / 2 - B); c.lineTo(x + k * 12, H / 2 + B); c.stroke(); } c.fillStyle = '#fff8e7'; for (const y of [-B, B]) { U.circ(c, t ? W : 0, H / 2 + y, 8); c.fill(); } }
        tr.push([g.b.x, g.b.y]); if (tr.length > 9) tr.shift(); tr.forEach((p, k) => { c.fillStyle = `rgba(255,255,255,${k * 0.025})`; U.circ(c, p[0], p[1], RB * k / 9); c.fill(); });
        for (const p of g.p) { if (C.snap.out[p.i]) continue; c.fillStyle = 'rgba(0,0,0,.28)'; U.circ(c, p.x + 5, p.y + 7, R); c.fill(); c.save(); c.translate(p.x, p.y); GM.Skins.balle(c, GM.Skins.de('maillots', C.P[p.i]), C.col(p.i), R); c.restore(); U.circ(c, p.x, p.y, R); c.lineWidth = p.k ? 6 : 3.5; c.strokeStyle = p.k ? '#fff' : p.i === C.me ? '#ffcb47' : 'rgba(20,20,20,.6)'; c.stroke(); if (GM.Skins.de('maillots', C.P[p.i]) === 'uni') { c.fillStyle = C.P[p.i].color; U.circ(c, p.x, p.y, 10); c.fill(); } c.font = '600 19px "Saira Condensed",sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff8e7'; c.fillText(C.name(p.i), p.x, p.y + R + 19); }
        const b = g.b; a += Math.hypot(b.x - ox, b.y - oy) / 26 * Math.sign(b.x - ox || 1); ox = b.x; oy = b.y; c.fillStyle = 'rgba(0,0,0,.3)'; U.circ(c, b.x + 4, b.y + 6, RB); c.fill(); c.save(); c.translate(b.x, b.y); c.rotate(a); c.fillStyle = '#fff'; U.circ(c, 0, 0, RB); c.fill(); c.fillStyle = '#222'; U.circ(c, 0, 0, 4.5); c.fill(); for (let k = 0; k < 5; k++) { U.circ(c, Math.cos(k * 1.257) * 10.5, Math.sin(k * 1.257) * 10.5, 2.8); c.fill(); } c.restore();
      } };
    },
  });
})();
