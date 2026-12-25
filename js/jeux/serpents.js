/* Serpentins : grandir, couper la route des autres. Habillage : rubans de fête sur papier crème, aucun néon. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, K = GM.K, TAILLE = { petite: 900, moyenne: 1400, grande: 2100 }, INF = 630; // durée au maximum = partie sans fin
  /** Recul de la caméra quand on devient énorme. */
  const LARGE = (r) => 1 + Math.max(0, r - 20) / 55;
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.R = TAILLE[c.world]; this.s = P.map((p, i) => ({ i, on: false, rt: 0 })); this.s.forEach((s) => this.spawn(s)); this.o = []; this.id = 0; for (let n = 0; n < this.R / 6; n++) this.orb(); }
    live(k, v) { if (k !== 'world') return false; this.R = TAILLE[v]; for (const s of this.s) if (s.on && Math.hypot(s.x, s.y) > this.R - 60) this.spawn(s); this.o = this.o.filter((o) => Math.hypot(o.x, o.y) < this.R - 20); return true; }
    orb(x, y, v) { if (x === undefined) { const a = U.rnd(0, 6.283), r = Math.sqrt(Math.random()) * (this.R - 30); x = Math.cos(a) * r; y = Math.sin(a) * r; } this.o.push({ i: ++this.id, x: Math.round(x), y: Math.round(y), v: v || 1 }); }
    spawn(s) { let b = null, bd = -1; for (let n = 0; n < 15; n++) { const a = U.rnd(0, 6.283), r = U.rnd(0, this.R * 0.75), x = Math.cos(a) * r, y = Math.sin(a) * r, d = Math.min(9e3, ...this.s.filter((q) => q.on && q !== s).map((q) => Math.hypot(q.x - x, q.y - y))); if (d > bd) { bd = d; b = [x, y]; } } Object.assign(s, { x: b[0], y: b[1], a: U.rnd(0, 6.283), on: true, m: 10, sf: 2, tr: [], ta: null }); for (let k = 0; k < 200; k++) s.tr.push([s.x - Math.cos(s.a) * k * 4, s.y - Math.sin(s.a) * k * 4]); }
    /** Plus le ruban est long, plus il est large : les géants sont faciles à piéger. */
    rad(s) { return 9 + Math.min(17, Math.sqrt(s.m) * 0.8) + Math.min(36, Math.max(0, s.m - 120) * 0.045); }
    len(s) { return 96 + Math.min(5600, s.m * 7.2); }
    pts(s) { const st = Math.max(4, Math.round(this.rad(s) * 0.17)), n = this.len(s) / 4, l = []; for (let k = 0; k < n; k += st) l.push(s.tr[Math.min(s.tr.length - 1, k)]); return l; }
    die(s, by) { s.on = false; s.rt = 3; this.ev('boom', s.x, s.y); const l = this.pts(s), v = Math.max(1, Math.round(s.m * 0.7 / l.length)); l.forEach((q) => { if (Math.hypot(...q) < this.R) this.orb(q[0] + U.rnd(-8, 8), q[1] + U.rnd(-8, 8), v); }); this.say(by !== undefined && by !== s.i ? `${this.P[by].name} piège ${this.P[s.i].name}` : `${this.P[s.i].name} heurte le bord`); }
    step(dt) {
      const inf = this.cfg.duration >= INF, left = this.cfg.duration - this.t; this.info = inf ? 'Partie sans fin · longueur en points' : `${Math.max(0, Math.ceil(left))} s · longueur en points`; if (left <= 0 && !inf) return this.finish();
      const bodies = this.s.filter((s) => s.on).map((s) => [s, this.pts(s), this.rad(s)]);
      for (const s of this.s) {
        const P = this.P[s.i]; if (P.out) { s.on = false; continue; } if (!s.on) { s.rt -= dt; if (s.rt <= 0) this.spawn(s); continue; } s.sf = Math.max(0, s.sf - dt); let ta = s.a, bo = !!(P.k & K.F);
        if (this.bot(s.i)) { s.th = (s.th || 0) - dt; if (s.th <= 0) { s.th = [0.35, 0.2, 0.1][this.cfg.bot]; s.ta = this.think(s, bodies); } ta = s.ta; bo = false; } else { const [dx, dy] = U.dir(P.k); if (dx || dy) { ta = Math.atan2(dy, dx); P.m = null; } else if (P.m) ta = P.m[0]; if (P.m && P.m[1]) bo = true; }
        const r = this.rad(s), w = Math.max(1.5, 4.6 - r * 0.07); s.a += U.clamp(U.dang(s.a, ta), -w * dt, w * dt); if (bo && s.m > 14) { s.m -= dt * 7; s.dr = (s.dr || 0) + dt * 7; if (s.dr > 2) { s.dr -= 2; const q = this.pts(s).pop(); this.orb(q[0], q[1], 1); } } else bo = false; s.bo = bo;
        const v = 165 * this.cfg.speed * (bo ? 1.75 : 1) * dt; s.x += Math.cos(s.a) * v; s.y += Math.sin(s.a) * v; let l = s.tr[0]; while (Math.hypot(s.x - l[0], s.y - l[1]) >= 4) { const d = Math.hypot(s.x - l[0], s.y - l[1]); l = [l[0] + (s.x - l[0]) / d * 4, l[1] + (s.y - l[1]) / d * 4]; s.tr.unshift(l); } s.tr.length = Math.min(s.tr.length, Math.max(400, Math.ceil(this.len(s) / 4) + 8));
        for (const o of this.o) if (!o.z) { const d = Math.hypot(o.x - s.x, o.y - s.y); if (d < r + 12) { o.z = 1; s.m += o.v; if (o.v > 1) this.ev('tick', s.x, s.y); } } this.sc[s.i] = Math.max(this.sc[s.i], Math.floor(s.m));
        if (Math.hypot(s.x, s.y) > this.R - 4) { this.die(s); continue; } if (s.sf <= 0) for (const [q, l, R] of bodies) { if (q === s || !q.on || q.sf > 0) continue; if (l.some((p) => Math.hypot(p[0] - s.x, p[1] - s.y) < R + r * 0.55)) { this.die(s, q.i); break; } }
      }
      this.o = this.o.filter((o) => !o.z); while (this.o.length < this.R / 6) this.orb();
    }
    think(s, B) { const danger = (a) => { for (let d = 30; d < 170; d += 28) { const x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d; if (Math.hypot(x, y) > this.R - 25) return 200 - d; for (const [q, l, R] of B) if (q !== s && q.on && l.some((p) => Math.hypot(p[0] - x, p[1] - y) < R + 26)) return 200 - d; } return 0; }; let b = null, bd = 1e9; for (const o of this.o) { const d = Math.hypot(o.x - s.x, o.y - s.y); if (d < 420) { const c = d / o.v + Math.abs(U.dang(s.a, Math.atan2(o.y - s.y, o.x - s.x))) * 45; if (c < bd) { bd = c; b = o; } } } const w = b ? Math.atan2(b.y - s.y, b.x - s.x) : Math.atan2(-s.y, -s.x) + 1; if (this.cfg.bot === 0 && Math.random() < 0.15) return s.a + U.rnd(-1, 1); let r = w, rs = danger(w); if (rs) for (const o of [0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, 3.1]) { const d = danger(s.a + o); if (d < rs) { rs = d; r = s.a + o; if (!d) break; } } return r; }
    view(i) { let c = this.s[i]; if (!c) c = this.s.slice().sort((a, b) => b.m - a.m)[0]; const zo = c.on ? LARGE(this.rad(c)) : 1, near = (x, y, m) => Math.abs(x - c.x) < 1050 * zo + m && Math.abs(y - c.y) < 680 * zo + m; return { R: this.R, c: { x: Math.round(c.x), y: Math.round(c.y) }, z: c.on ? 0 : Math.ceil(c.rt), p: this.s.filter((s) => s.on).map((s) => { const l = this.pts(s), v = l.some((q) => near(q[0], q[1], 60)); return { i: s.i, x: Math.round(s.x), y: Math.round(s.y), a: U.r2(s.a), r: U.r1(this.rad(s)), f: s.sf > 0 ? 1 : 0, o: s.bo ? 1 : 0, b: v ? l.flat().map(Math.round) : [] }; }), o: this.o.filter((o) => near(o.x, o.y, 0)).map((o) => [o.i, o.x, o.y, o.v]) }; }
  }
  GM.engine('serpents', {
    create: (c, P) => new G(c, P), lerp: ['p', 'c'], jump: 160, hud: 'right', perPlayer: true, pads: 'UDLRF', tlabel: { F: 'Vite' }, cursor: 'crosshair', hz: 20,
    keysT: '[Croix] ou glisse le doigt : diriger. [Vite] : accélérer (fait maigrir)',
    keys: 'Souris ou {MOVE} : diriger. Clic ou {F} : accélérer (fait maigrir)',
    theme: { bg: '#fbf3e4', fg: '#2d3142', ac: '#ef8354', panel: 'rgba(255,255,255,.88)', font: "'Nunito',sans-serif", gfont: 'Nunito:wght@600;900', rad: '16px' },
    client(C) {
      const COL = ['#ef8354', '#4f9d8f', '#e0b84c', '#8b6fb3', '#d6607c'];
      return {
        mouse: () => (C.mx || C.my ? [U.r2(Math.atan2(C.my - C.H / 2, C.mx - C.W / 2)), C.down && !C.touch ? 1 : 0] : null),
        draw(c, w, h, g) {
          const me = g.p.find((s) => s.i === C.me), Z = Math.max(w / 1500, h / 950) / (me ? LARGE(me.r) : 1), cx = me ? me.x : g.c.x, cy = me ? me.y : g.c.y; c.fillStyle = '#d9cdb8'; c.fillRect(0, 0, w, h); c.translate(w / 2, h / 2); c.scale(Z, Z); c.translate(-cx, -cy);
          c.fillStyle = '#fbf3e4'; U.circ(c, 0, 0, g.R); c.fill(); c.fillStyle = 'rgba(45,49,66,.07)'; const q = 60; for (let x = Math.floor((cx - 900) / q) * q; x < cx + 900 / Math.min(1, Z); x += q) for (let y = Math.floor((cy - 600) / q) * q; y < cy + 600 / Math.min(1, Z); y += q) if (x * x + y * y < g.R * g.R) { c.fillRect(x - 2, y - 2, 4, 4); } c.strokeStyle = '#ef8354'; c.lineWidth = 12; c.setLineDash([40, 24]); U.circ(c, 0, 0, g.R); c.stroke(); c.setLineDash([]);
          for (const [i, x, y, v] of g.o) { const r = 5 + Math.min(7, v * 1.4); c.save(); c.translate(x, y); c.rotate(i); c.fillStyle = COL[i % 5]; if (i % 3 === 0) c.fillRect(-r, -r * 0.6, r * 2, r * 1.2); else if (i % 3 === 1) { U.circ(c, 0, 0, r); c.fill(); } else { c.beginPath(); c.moveTo(0, -r * 1.2); c.lineTo(r, r * 0.8); c.lineTo(-r, r * 0.8); c.fill(); } c.restore(); }
          for (const s of g.p) { const P = C.P[s.i], B = s.b; if (!B.length) continue; c.globalAlpha = s.f ? 0.55 : 1; c.lineCap = c.lineJoin = 'round'; const line = (col, wd, dy) => { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(s.x, s.y + dy); for (let k = 2; k < B.length; k += 2) c.lineTo(B[k], B[k + 1] + dy); c.stroke(); }; line('rgba(45,49,66,.16)', s.r * 2, 7); line(U.shade(P.color, -0.3), s.r * 2, 0); line(P.color, s.r * 2 - 5, 0); const dg = GM.Skins.degrade(GM.Skins.de('serpents', P)); if (dg) { c.lineWidth = s.r * 2 - 5; const n = B.length / 2, pas = Math.max(1, Math.floor(n / 48)); for (let k = n - 1; k > 0; k -= pas) { const a = Math.max(0, k - pas); c.strokeStyle = GM.Skins.teinte(dg, k / (n - 1)); c.beginPath(); c.moveTo(B[k * 2], B[k * 2 + 1]); for (let z = k - 1; z >= a; z--) if (z) c.lineTo(B[z * 2], B[z * 2 + 1]); else c.lineTo(s.x, s.y); c.stroke(); } } else { c.setLineDash([10, 22]); line('rgba(255,255,255,.6)', s.r * 0.8, 0); c.setLineDash([]); } if (s.o) { c.strokeStyle = '#ef8354'; c.lineWidth = 3; U.circ(c, s.x, s.y, s.r + 7); c.stroke(); }
            c.fillStyle = P.color; U.circ(c, s.x, s.y, s.r + 1); c.fill(); for (const e of [-0.6, 0.6]) { const x = s.x + Math.cos(s.a + e) * s.r * 0.65, y = s.y + Math.sin(s.a + e) * s.r * 0.65; c.fillStyle = '#fff'; U.circ(c, x, y, s.r * 0.36); c.fill(); c.fillStyle = '#2d3142'; U.circ(c, x + Math.cos(s.a) * 2, y + Math.sin(s.a) * 2, s.r * 0.18); c.fill(); } c.globalAlpha = 1; c.fillStyle = '#2d3142'; c.font = '900 17px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText(P.name, s.x, s.y - s.r - 13); }
          c.setTransform(1, 0, 0, 1, 0, 0); const d = c.canvas.width / w; c.scale(d, d); const M = 58, X = 78, Y = h - 122; c.fillStyle = 'rgba(255,255,255,.85)'; U.circ(c, X, Y, M); c.fill(); c.strokeStyle = '#2d3142'; c.lineWidth = 2; c.stroke(); for (const s of g.p) { c.fillStyle = C.P[s.i].color; U.circ(c, X + s.x / g.R * M, Y + s.y / g.R * M, s.i === C.me ? 5 : 3); c.fill(); } if (g.z) { c.fillStyle = '#2d3142'; c.font = '900 34px Nunito,sans-serif'; c.textAlign = 'center'; c.fillText(`Retour dans ${g.z} s`, w / 2, h / 2); }
        },
      };
    },
  });
})();
