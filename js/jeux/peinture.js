/* Coup de Peinture : couvrir le sol de sa couleur. Habillage : atelier blanc, taches franches, étiquettes de pots. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, K = GM.K, W = 44, H = 26, S = 28, A = 'abcdefghijkl';
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.g = Array(W * H).fill(-1); this.s = P.map((p, i) => { const a = i / P.length * 6.283; return { i, x: W * S / 2 + Math.cos(a) * W * S * 0.38, y: H * S / 2 + Math.sin(a) * H * S * 0.36, vx: 0, vy: 0, b: 0, v: 0, d: 0, cd: 0, st: 0, tx: 0, ty: 0, th: 0 }; }); this.u = []; this.nu = 4; this.id = 0; }
    paint(i, x, y, r) { const q = Math.ceil(r / S), cx = Math.floor(x / S), cy = Math.floor(y / S); for (let b = cy - q; b <= cy + q; b++) for (let a = cx - q; a <= cx + q; a++) { if (a < 0 || b < 0 || a >= W || b >= H || Math.hypot((a + 0.5) * S - x, (b + 0.5) * S - y) > r) continue; const k = b * W + a, o = this.g[k]; if (o === i) continue; if (o >= 0 && this.teams && this.ally(o, i)) continue; if (o >= 0) this.n[o]--; this.g[k] = i; this.n[i]++; } }
    dash(s) { if (s.cd > 0 || s.st > 0) return; s.cd = 2.6; s.d = 0.22; const l = Math.hypot(s.vx, s.vy) || 1; s.vx = s.vx / l * 760; s.vy = s.vy / l * 760; this.ev('jump', s.x, s.y); }
    input(i, a) { if (a.t === 'd') this.dash(this.s[i]); }
    think(s) { let b = -1e9; const lv = this.cfg.bot; for (let n = 0; n < [4, 12, 30][lv]; n++) { const x = U.int(1, W - 2), y = U.int(1, H - 2); let v = -Math.hypot(x * S - s.x, y * S - s.y) / 60; for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) { const o = this.g[(y + j) * W + x + k]; if (o < 0) v += 1; else if (!this.ally(o, s.i)) v += 1.4; } if (v > b) { b = v; s.tx = (x + 0.5) * S; s.ty = (y + 0.5) * S; } } if (lv && this.u.length) { const u = this.u.slice().sort((a, c) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(c.x - s.x, c.y - s.y))[0]; if (Math.hypot(u.x - s.x, u.y - s.y) < 330) { s.tx = u.x; s.ty = u.y; } } }
    step(dt) {
      this.n = this.n || this.P.map(() => 0); const left = this.cfg.duration - this.t; this.info = `${Math.max(0, Math.ceil(left))} s`; if (left <= 0) return this.finish();
      if (this.cfg.items && (this.nu -= dt) <= 0) { this.nu = U.rnd(3, 6); if (this.u.length < 5) this.u.push({ i: ++this.id, x: U.rnd(60, W * S - 60), y: U.rnd(60, H * S - 60), k: U.int(0, 2) }); }
      for (const s of this.s) {
        if (this.P[s.i].out) continue; for (const k of ['b', 'v', 'd', 'cd', 'st']) s[k] = Math.max(0, s[k] - dt); let [dx, dy] = U.dir(this.P[s.i].k);
        if (this.bot(s.i)) { s.th -= dt; const d = Math.hypot(s.tx - s.x, s.ty - s.y); if (d < 20 || s.th <= 0) { this.think(s); s.th = U.rnd(1.2, 2.4); } dx = (s.tx - s.x) / (d || 1); dy = (s.ty - s.y) / (d || 1); if (this.cfg.bot && s.cd <= 0 && this.s.some((o) => o !== s && !this.ally(o.i, s.i) && Math.hypot(o.x - s.x, o.y - s.y) < 95 && (o.x - s.x) * s.vx + (o.y - s.y) * s.vy > 0)) this.dash(s); }
        if (s.st > 0) dx = dy = 0; const mx = 235 * this.cfg.speed * (s.v > 0 ? 1.55 : 1); if (s.d <= 0) { const e = 1 - Math.exp(-9 * dt); s.vx += (dx * mx - s.vx) * e; s.vy += (dy * mx - s.vy) * e; } s.x = U.clamp(s.x + s.vx * dt, 14, W * S - 14); s.y = U.clamp(s.y + s.vy * dt, 14, H * S - 14); if (s.st <= 0) this.paint(s.i, s.x, s.y, s.b > 0 ? 82 : 38);
        for (const o of this.s) if (o !== s && !this.P[o.i].out) { const X = o.x - s.x, Y = o.y - s.y, d = Math.hypot(X, Y) || 1; if (d < 38) { o.x = U.clamp(o.x + X / d * (38 - d) / 2, 14, W * S - 14); o.y = U.clamp(o.y + Y / d * (38 - d) / 2, 14, H * S - 14); if (s.d > 0 && o.st <= 0 && !this.ally(o.i, s.i)) { o.st = 1.1; s.d = 0; this.paint(s.i, o.x, o.y, 120); this.ev('splash', o.x, o.y, s.i); this.say(`${this.P[s.i].name} éclabousse ${this.P[o.i].name}`); } } }
        this.u = this.u.filter((u) => { if (Math.hypot(u.x - s.x, u.y - s.y) > 36) return true; if (u.k === 0) s.b = 6; else if (u.k === 1) s.v = 6; else { this.paint(s.i, u.x, u.y, 175); this.ev('splash', u.x, u.y, s.i); } this.ev('pick', u.x, u.y); return false; });
      }
      this.n.forEach((n, i) => { this.sc[i] = Math.round(n / (W * H) * 1000) / 10; });
    }
    teamSum(t) { return Math.round(super.teamSum(t) * 10) / 10; }
    view() { return { g: this.g.map((v) => (v < 0 ? '.' : A[v])).join(''), p: this.s.map((s) => ({ i: s.i, x: U.r1(s.x), y: U.r1(s.y), b: s.b > 0 ? 1 : 0, s: s.st > 0 ? 1 : 0, c: s.cd > 0 ? 0 : 1 })), u: this.u.map((u) => [Math.round(u.x), Math.round(u.y), u.k]) }; }
  }
  GM.engine('peinture', {
    create: (c, P) => new G(c, P), lerp: ['p'], hud: 'top', pads: 'UDLRF', tlabel: { F: 'Plonger' }, wide: true, hz: 18, score: (s) => `${Math.round(s * 10) / 10} %`,
    keys: '{MOVE} : peindre en marchant. {F} : plongeon qui éclabousse un adversaire',
    theme: { bg: '#f3f1ec', fg: '#232323', ac: '#e4572e', panel: '#ffffff', font: "'Rubik Mono One',sans-serif", gfont: 'Rubik+Mono+One', rad: '30px' },
    client(C) {
      let pop = []; const col = (i) => (C.cfg.teams ? U.shade(C.cfg.teams[C.P[i].team].c, (i % 3) * 0.13) : C.P[i].color);
      return {
        key(k, e) { if (k === 'F' && !e.repeat) C.send({ t: 'd' }); }, fx(e) { if (e.s === 'splash' && e.d !== undefined) pop.push([e.x, e.y, 0.4, e.d]); },
        draw(c, w, h, g, dt) {
          c.fillStyle = '#dedad0'; c.fillRect(0, 0, w, h); C.fit(c, W * S, H * S); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(9, 11, W * S, H * S); c.fillStyle = '#fbfaf6'; c.fillRect(0, 0, W * S, H * S); c.strokeStyle = 'rgba(0,0,0,.05)'; c.lineWidth = 2; for (let x = 0; x <= W; x += 4) { c.beginPath(); c.moveTo(x * S, 0); c.lineTo(x * S, H * S); c.stroke(); } for (let y = 0; y <= H; y += 4) { c.beginPath(); c.moveTo(0, y * S); c.lineTo(W * S, y * S); c.stroke(); }
          c.save(); c.beginPath(); c.rect(0, 0, W * S, H * S); c.clip(); const by = {}; for (let k = 0; k < g.g.length; k++) if (g.g[k] !== '.') (by[g.g[k]] = by[g.g[k]] || []).push(k); for (const l in by) { c.fillStyle = col(A.indexOf(l)); c.beginPath(); for (const k of by[l]) { const x = (k % W + 0.5) * S, y = (Math.floor(k / W) + 0.5) * S; c.moveTo(x + 19, y); c.arc(x, y, S * 0.64 + (k * 7 % 5) * 0.5, 0, 6.3); } c.fill(); }
          pop = pop.filter((p) => (p[2] -= dt) > 0); for (const p of pop) { c.fillStyle = col(p[3]); for (let k = 0; k < 9; k++) { U.circ(c, p[0] + Math.cos(k * 0.7) * (0.4 - p[2]) * 420, p[1] + Math.sin(k * 0.7) * (0.4 - p[2]) * 420, p[2] * 45); c.fill(); } } c.restore();
          for (const [x, y, k] of g.u) { c.save(); c.translate(x, y); c.fillStyle = '#232323'; U.rr(c, -19, -17, 38, 36, 5); c.fill(); c.fillStyle = ['#ffd23f', '#3ddc97', '#ff5d8f'][k]; c.beginPath(); c.ellipse(0, -16, 19, 7, 0, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '17px "Rubik Mono One",sans-serif'; c.textAlign = 'center'; c.fillText(['XL', '»', '✸'][k], 0, 10); c.restore(); }
          for (const p of g.p) { if (C.snap.out[p.i]) continue; const q = p.b ? 27 : 20; c.save(); c.translate(p.x, p.y); c.fillStyle = 'rgba(0,0,0,.22)'; U.circ(c, 4, 6, q); c.fill(); c.fillStyle = '#fff'; U.circ(c, 0, 0, q); c.fill(); c.lineWidth = 6; c.strokeStyle = '#232323'; c.stroke(); c.fillStyle = col(p.i); U.circ(c, 0, 0, q - 8); c.fill(); c.fillStyle = '#232323'; c.font = '14px "Rubik Mono One",sans-serif'; c.textAlign = 'center'; if (p.s) c.fillText('× ×', 0, 5); else { U.circ(c, -5, -2, 2.6); c.fill(); U.circ(c, 5, -2, 2.6); c.fill(); } const ch = GM.Skins.de('chapeau', C.P[p.i]), hn = -q - 9 - GM.Skins.haut(ch, q); GM.Skins.chapeau(c, ch, 0, 0, q, col(p.i)); c.fillStyle = '#232323'; c.lineWidth = 5; c.strokeStyle = '#fff'; c.strokeText(C.name(p.i), 0, hn); c.fillText(C.name(p.i), 0, hn); if (p.i === C.me && p.c) { c.strokeStyle = '#232323'; c.lineWidth = 2; c.setLineDash([5, 5]); U.circ(c, 0, 0, q + 7); c.stroke(); } c.restore(); }
        },
      };
    },
  });
})();
