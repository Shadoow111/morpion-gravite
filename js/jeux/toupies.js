/* Toupies : pousser les autres hors du plateau. Habillage : laque japonaise rouge et or, vue de dessus. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, K = GM.K, R0 = 300, TR = 26;
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.rd = 0; this.start(); }
    start() { this.rd++; this.R = R0; this.rt = 0; this.w8 = 0; const l = this.active(), o = U.rnd(0, 6); this.tp = this.P.map((p, i) => { const a = o + l.indexOf(i) * 6.283 / l.length; return { i, x: Math.cos(a) * 205, y: Math.sin(a) * 205, vx: 0, vy: 0, on: !p.out, s: 1, cd: 0, a: 0, fall: 0 }; }); this.info = `Manche ${this.rd}/${this.cfg.rounds}`; }
    step(dt) {
      if (this.w8 > 0) { this.w8 -= dt; if (this.w8 <= 0) { if (this.rd >= this.cfg.rounds) this.finish(); else this.start(); } }
      this.rt += dt; if (this.rt > 18) this.R = Math.max(20, R0 - (this.rt - 18) * 6);
      const L = this.tp.filter((t) => t.on);
      for (const t of this.tp) {
        t.a = (t.a + dt * (8 + 22 * t.s) * this.cfg.spin) % 6.283; if (!t.on) { if (t.fall && t.fall < 1) { t.fall = Math.min(1, t.fall + dt * 2); t.x += t.vx * dt; t.y += t.vy * dt; } continue; }
        t.cd = Math.max(0, t.cd - dt); t.s = Math.max(0.35, t.s - dt * 0.012); t.dash = Math.max(0, (t.dash || 0) - dt);
        const P = this.P[t.i]; let [dx, dy] = U.dir(P.k), f = !!(P.k & K.F);
        if (this.bot(t.i)) { const r = Math.hypot(t.x, t.y), lv = this.cfg.bot; let e = null, bd = 1e9; for (const q of L) if (q !== t) { const d = Math.hypot(q.x - t.x, q.y - t.y) - Math.hypot(q.x, q.y) * 0.3; if (d < bd) { bd = d; e = q; } } let gx = 0, gy = 0; if (r > this.R * [0.85, 0.72, 0.62][lv]) { gx = -t.x; gy = -t.y; } else if (e) { gx = e.x + e.vx * 0.2 - t.x; gy = e.y + e.vy * 0.2 - t.y; f = lv > 0 && Math.hypot(gx, gy) < 150 && Math.hypot(e.x, e.y) > r * 0.8 && Math.random() < 0.05 * lv; } const l = Math.hypot(gx, gy) || 1; dx = gx / l; dy = gy / l; } else if (!dx && !dy && P.m) { const l = Math.hypot(P.m[0] - t.x, P.m[1] - t.y); if (l > 12) { dx = (P.m[0] - t.x) / l; dy = (P.m[1] - t.y) / l; } }
        t.vx += dx * 520 * dt; t.vy += dy * 520 * dt;
        if (f && !t.cd && (dx || dy)) { t.vx += dx * 330; t.vy += dy * 330; t.cd = 2.2; t.dash = 0.35; this.ev('jump', t.x, t.y); }
        t.vx -= t.x * 0.5 * dt; t.vy -= t.y * 0.5 * dt; const fr = Math.pow(0.32, dt); t.vx *= fr; t.vy *= fr; t.x += t.vx * dt; t.y += t.vy * dt;
      }
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
        const a = L[i], b = L[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; if (d >= TR * 2) continue; const nx = dx / d, ny = dy / d, o = (TR * 2 - d) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
        const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (v > 0) continue; const k = 60 * this.cfg.spin, J = -v * 0.95 + k, wa = a.dash ? 0.45 : 1, wb = b.dash ? 0.45 : 1; a.vx -= nx * J * wa; a.vy -= ny * J * wa; b.vx += nx * J * wb; b.vy += ny * J * wb; a.vx += -ny * k * 0.5; a.vy += nx * k * 0.5; b.vx -= -ny * k * 0.5; b.vy -= nx * k * 0.5; a.by = b.i; b.by = a.i; a.bt = b.bt = this.t; a.s -= 0.02; b.s -= 0.02; this.ev('hit', (a.x + b.x) / 2, (a.y + b.y) / 2);
      }
      for (const t of L) if (Math.hypot(t.x, t.y) > this.R + 8) { t.on = false; t.fall = 0.01; this.ev('boom', t.x, t.y); if (t.by != null && this.t - t.bt < 4) { this.sc[t.by]++; this.say(`${this.P[t.by].name} éjecte ${this.P[t.i].name}`); } else this.say(`${this.P[t.i].name} sort du plateau`); }
      if (!this.w8) { const n = this.tp.filter((t) => t.on); if (n.length <= 1) { if (n[0]) { this.sc[n[0].i] += 3; this.say(`${this.P[n[0].i].name} remporte la manche`); } this.ev('win'); this.w8 = 2.5; } }
    }
    drop(i) { this.tp[i].on = false; }
    view() { return { R: U.r1(this.R), p: this.tp.map((t) => ({ i: t.i, x: U.r1(t.x), y: U.r1(t.y), a: U.r2(t.a), on: t.on ? 1 : 0, f: U.r2(t.fall), c: U.r1(t.cd), s: U.r2(t.s), d: t.dash ? 1 : 0 })) }; }
  }
  GM.engine('toupies', {
    create: (c, P) => new G(c, P), lerp: ['p'], hud: 'right', pads: 'UDLRF', tlabel: { F: 'Charge' },
    keysT: '[Croix] ou glisse le doigt : diriger. [Charge] : foncer',
    keys: '{MOVE} ou souris : diriger. {F} ou clic : charge',
    theme: { bg: '#1c0f13', fg: '#f7e7c6', ac: '#d8a03a', panel: 'rgba(60,12,20,.88)', font: "'Yuji Syuku',serif", gfont: 'Yuji+Syuku', rad: '40px 6px' },
    client(C) {
      let sp = [];
      return {
        mouse: () => (C.down || C.mx ? C.world(C.mx, C.my).map((x) => Math.round(x - 340)) : null),
        press() { C.send({ k: C.bits | K.F }); }, release() { C.send({ k: C.bits & ~K.F }); },
        fx(e) { if (e.s === 'hit') for (let i = 0; i < 9; i++) sp.push([e.x, e.y, U.rnd(-190, 190), U.rnd(-190, 190), 0.4]); },
        draw(c, w, h, g, dt) {
          c.fillStyle = '#1c0f13'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(216,160,58,.13)'; c.lineWidth = 2; for (let y = 0; y < h + 40; y += 40) for (let x = (y / 40) % 2 * 40; x < w + 80; x += 80) for (const r of [40, 28, 16]) { c.beginPath(); c.arc(x, y, r, Math.PI, 0); c.stroke(); }
          C.fit(c, 680, 680); c.translate(340, 340);
          c.fillStyle = '#000'; c.globalAlpha = 0.5; U.circ(c, 0, 22, g.R + 26); c.fill(); c.globalAlpha = 1;
          c.fillStyle = '#d8a03a'; U.circ(c, 0, 0, g.R + 18); c.fill(); c.fillStyle = '#8f1524'; U.circ(c, 0, 0, g.R + 10); c.fill(); const gr = c.createRadialGradient(0, 0, 10, 0, 0, g.R); gr.addColorStop(0, '#6d0f1b'); gr.addColorStop(0.75, '#a81c2e'); gr.addColorStop(1, '#c92c3c'); c.fillStyle = gr; U.circ(c, 0, 0, g.R); c.fill(); c.strokeStyle = 'rgba(247,215,140,.5)'; c.lineWidth = 2; for (const r of [0.3, 0.62, 0.95]) { U.circ(c, 0, 0, g.R * r); c.stroke(); } for (let i = 0; i < 12; i++) { c.save(); c.rotate(i * Math.PI / 6); c.beginPath(); c.moveTo(g.R * 0.32, 0); c.quadraticCurveTo(g.R * 0.46, 16, g.R * 0.6, 0); c.quadraticCurveTo(g.R * 0.46, -16, g.R * 0.32, 0); c.stroke(); c.restore(); }
          for (const t of g.p.slice().sort((a, b) => a.on - b.on)) { if (!t.on && (!t.f || t.f >= 1)) continue; const P = C.P[t.i]; c.save(); c.translate(t.x, t.y); if (!t.on) { c.scale(1 - t.f * 0.8, 1 - t.f * 0.8); c.globalAlpha = 1 - t.f; }
            c.fillStyle = 'rgba(0,0,0,.35)'; U.circ(c, 5, 9, TR); c.fill(); if (t.d) { c.fillStyle = 'rgba(255,230,150,.45)'; U.circ(c, 0, 0, TR + 11); c.fill(); }
            c.save(); c.rotate(t.a); c.fillStyle = U.shade(P.color, -0.35); U.circ(c, 0, 0, TR); c.fill(); c.fillStyle = P.color; for (let k = 0; k < 3; k++) { c.rotate(2.0944); c.beginPath(); c.arc(0, 0, TR, 0, 1.1); c.lineTo(0, 0); c.fill(); } c.restore(); c.fillStyle = '#f7e7c6'; U.circ(c, 0, 0, 12); c.fill(); c.font = '15px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(P.skin || '', 0, 1); c.strokeStyle = t.i === C.me ? '#fff' : '#d8a03a'; c.lineWidth = t.i === C.me ? 4 : 2; U.circ(c, 0, 0, TR); c.stroke();
            if (t.i === C.me && t.c > 0) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, TR + 8, -1.57, -1.57 + 6.283 * (1 - t.c / 2.2)); c.stroke(); } c.restore(); c.fillStyle = '#f7e7c6'; c.font = '14px "Yuji Syuku",serif'; c.textAlign = 'center'; if (t.on) c.fillText(P.name, t.x, t.y - 38); }
          sp = sp.filter((s) => (s[4] -= dt) > 0); c.fillStyle = '#ffe08a'; for (const s of sp) { s[0] += s[2] * dt; s[1] += s[3] * dt; c.fillRect(s[0], s[1], 4, 4); }
        },
      };
    },
  });
})();
