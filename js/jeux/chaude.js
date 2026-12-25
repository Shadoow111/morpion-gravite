/* La Patate Chaude : la patate passe au contact, celui qui la tient quand elle éclate est éliminé. Habillage : fête foraine la nuit. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, K = GM.K, W = 960, H = 620, R = 22;
  const PLOTS = [[260, 190, 44], [700, 190, 44], [480, 310, 62], [260, 430, 44], [700, 430, 44]];
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.r = 0; this.s = P.map((p, i) => ({ i, x: 0, y: 0, vx: 0, vy: 0, cd: 0, d: 0, fx: 1, fy: 0, mort: 0 })); this.manche(); }
    manche() {
      if (this.r >= this.cfg.rounds) return this.finish();
      this.r++; const l = this.active(); l.forEach((i, n) => { const a = n / l.length * 6.283, s = this.s[i]; Object.assign(s, { x: W / 2 + Math.cos(a) * 380, y: H / 2 + Math.sin(a) * 240, vx: 0, vy: 0, mort: 0, cd: 0, d: 0 }); });
      this.pause = 2; this.donner(U.pick(l));
    }
    donner(i, de) { this.porteur = i; this.gel = 0.7; this.turn = i; this.de = de; if (this.meche === undefined || this.meche <= 0) this.meche = U.rnd(0.7, 1.4) * this.cfg.fuse; }
    vivants() { return this.active().filter((i) => !this.s[i].mort); }
    dash(s) { if (s.cd > 0) return; s.cd = 2; s.d = 0.18; this.ev('jump', s.x, s.y); }
    input(i, a) { if (a.t === 'd') this.dash(this.s[i]); }
    botDir(s) {
      const l = this.vivants().filter((i) => i !== s.i).map((i) => this.s[i]); if (!l.length) return [0, 0];
      let x, y;
      if (s.i === this.porteur) { const c = l.reduce((a, b) => (Math.hypot(a.x - s.x, a.y - s.y) < Math.hypot(b.x - s.x, b.y - s.y) ? a : b)); x = c.x - s.x; y = c.y - s.y; if (Math.hypot(x, y) < 130 && this.cfg.bot > 0 && Math.random() < 0.05) this.dash(s); }
      else { const q = this.s[this.porteur], dx = s.x - q.x, dy = s.y - q.y, d = Math.hypot(dx, dy) || 1; x = dx / d; y = dy / d; x += (W / 2 - s.x) / 500 * (d < 260 ? 1.2 : 0.4) - y * 0.5; y += (H / 2 - s.y) / 340 * (d < 260 ? 1.2 : 0.4) + x * 0.3; if (d < 110 && this.cfg.bot === 2 && Math.random() < 0.06) this.dash(s); }
      for (const [px, py, pr] of PLOTS) { const dx = s.x - px, dy = s.y - py, d = Math.hypot(dx, dy); if (d < pr + 60) { x += dx / d * 0.9 * (s.i === this.porteur ? 100 : 1); y += dy / d * 0.9 * (s.i === this.porteur ? 100 : 1); } }
      const n = Math.hypot(x, y) || 1; return [x / n, y / n];
    }
    step(dt) {
      this.info = `Manche ${this.r}/${this.cfg.rounds}`;
      if (this.pause > 0) { this.pause -= dt; return; }
      this.gel = Math.max(0, this.gel - dt); this.meche -= dt;
      for (const i of this.vivants()) {
        const s = this.s[i], bot = this.bot(i), [dx, dy] = bot ? this.botDir(s) : U.dir(this.P[i].k);
        if (dx || dy) { s.fx = dx; s.fy = dy; }
        s.cd = Math.max(0, s.cd - dt); s.d = Math.max(0, s.d - dt);
        if (i === this.porteur && this.gel > 0) { s.vx = s.vy = 0; continue; }
        const v = (i === this.porteur ? 268 : 245) * (bot ? [0.82, 0.92, 1][this.cfg.bot] : 1);
        if (s.d > 0) { s.vx = s.fx * 700; s.vy = s.fy * 700; } else { const k = 1 - Math.exp(-12 * dt); s.vx += (dx * v - s.vx) * k; s.vy += (dy * v - s.vy) * k; }
        s.x = U.clamp(s.x + s.vx * dt, R, W - R); s.y = U.clamp(s.y + s.vy * dt, R, H - R);
        for (const [px, py, pr] of PLOTS) { const ex = s.x - px, ey = s.y - py, d = Math.hypot(ex, ey) || 1; if (d < pr + R) { s.x = px + ex / d * (pr + R); s.y = py + ey / d * (pr + R); } }
      }
      const l = this.vivants(), q = this.s[this.porteur];
      if (this.gel <= 0 && q && !q.mort) for (const i of l) { const o = this.s[i]; if (i !== q.i && !(i === this.de && this.meche > 0 && this.gel > -1 && o.d > 0) && Math.hypot(o.x - q.x, o.y - q.y) < R * 2 + 3) { this.sc[q.i] += 2; this.ev('hit', o.x, o.y); this.donner(i, q.i); break; } }
      if (this.meche <= 0) {
        const s = this.s[this.porteur]; s.mort = 1; this.ev('boom', s.x, s.y); this.say(`La patate éclate sur ${this.P[s.i].name} !`);
        const reste = this.vivants(); for (const i of reste) this.sc[i] += 5;
        if (reste.length <= 1) { if (reste.length) this.sc[reste[0]] += 10; this.pause = 2; this.manche(); } else { this.meche = 0; this.donner(U.pick(reste)); this.pause = 1; }
      }
    }
    drop(i) { this.s[i].mort = 1; if (i === this.porteur && this.vivants().length) { this.meche = 0; this.donner(U.pick(this.vivants())); } }
    view() { return { p: this.s.map((s) => ({ i: s.i, x: U.r1(s.x), y: U.r1(s.y), m: s.mort, c: s.cd > 0 ? 1 : 0, fx: U.r2(s.fx), fy: U.r2(s.fy) })), q: this.porteur, u: this.meche < 3 ? 1 : 0 }; }
  }
  GM.engine('chaude', {
    create: (c, P) => new G(c, P), lerp: ['p'], jump: 200, hud: 'left', pads: 'UDLRF', tlabel: { F: 'Élan' },
    keys: '{MOVE} : courir. {F} : élan. Refile la patate en touchant quelqu’un',
    theme: { bg: '#141033', fg: '#fff4d6', ac: '#ff9f1c', panel: 'rgba(28,20,70,.9)', font: "'Lilita One',sans-serif", gfont: 'Lilita+One', rad: '14px' },
    client(C) {
      let t = 0, pts = [];
      return {
        key(k, e) { if (!e.repeat && k === 'F') C.send({ t: 'd' }); },
        fx(e) { if (e.s === 'boom') for (let i = 0; i < 40; i++) pts.push([e.x, e.y, U.rnd(-420, 420), U.rnd(-420, 420), U.rnd(0.4, 1)]); },
        draw(c, w, h, g, dt) {
          t += dt; c.fillStyle = '#141033'; c.fillRect(0, 0, w, h); C.fit(c, W, H);
          c.fillStyle = '#2a2160'; U.rr(c, 0, 0, W, H, 40); c.fill(); c.strokeStyle = '#ff9f1c'; c.lineWidth = 6; c.stroke();
          c.fillStyle = 'rgba(255,255,255,.05)'; for (let x = 40; x < W; x += 80) c.fillRect(x, 6, 40, H - 12);
          for (let i = 0; i < 44; i++) { const k = i / 44, x = k < 0.5 ? k * 2 * W : (1 - k) * 2 * W, y = k < 0.5 ? -10 : H + 10; c.fillStyle = (Math.floor(t * 3) + i) % 2 ? '#ffd23f' : '#ff5d8f'; U.circ(c, x, y, 5); c.fill(); }
          for (const [x, y, r] of PLOTS) { c.fillStyle = 'rgba(0,0,0,.3)'; U.circ(c, x + 6, y + 10, r); c.fill(); for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#fff4d6' : '#e8452c'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, k * 0.785, (k + 1) * 0.785); c.fill(); } c.fillStyle = '#ffd23f'; U.circ(c, x, y, 9); c.fill(); }
          for (const p of g.p) {
            if (p.m || C.P[p.i].out) continue; const P = C.P[p.i];
            c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(p.x, p.y + R - 3, R, 8, 0, 0, 7); c.fill();
            c.fillStyle = P.color; U.circ(c, p.x, p.y, R); c.fill(); c.strokeStyle = p.i === C.me ? '#fff' : 'rgba(0,0,0,.4)'; c.lineWidth = 3; c.stroke();
            for (const s of [-7, 7]) { c.fillStyle = '#fff'; U.circ(c, p.x + s + p.fx * 5, p.y - 4 + p.fy * 5, 6); c.fill(); c.fillStyle = '#141033'; U.circ(c, p.x + s + p.fx * 7, p.y - 4 + p.fy * 7, g.q === p.i ? 1.6 : 3); c.fill(); }
            const ch = GM.Skins.de('chapeau', P); GM.Skins.chapeau(c, ch, p.x, p.y, R, P.color);
            c.font = '15px "Lilita One",sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff4d6'; c.fillText(P.name, p.x, p.y + R + 17);
            if (g.q === p.i) {
              const y = p.y - R - 24 - GM.Skins.haut(ch, R) + Math.sin(t * (g.u ? 30 : 10)) * (g.u ? 4 : 2), x = p.x;
              c.fillStyle = g.u && Math.floor(t * 8) % 2 ? '#ff4d4d' : '#b98145'; c.beginPath(); c.ellipse(x, y, 20, 15, -0.35, 0, 7); c.fill(); c.strokeStyle = '#5a3825'; c.lineWidth = 2.5; c.stroke();
              c.fillStyle = '#5a3825'; for (const [a, b] of [[-9, 2], [4, -6], [8, 6]]) { U.circ(c, x + a, y + b, 1.8); c.fill(); }
              c.strokeStyle = '#ddd'; c.beginPath(); c.moveTo(x + 13, y - 10); c.quadraticCurveTo(x + 22, y - 22, x + 28, y - 16); c.stroke(); c.fillStyle = Math.floor(t * 12) % 2 ? '#ffd23f' : '#ff7b2e'; U.circ(c, x + 28, y - 16, 4 + Math.sin(t * 25)); c.fill();
            }
          }
          pts = pts.filter((p) => (p[4] -= dt) > 0); for (const p of pts) { p[0] += p[2] * dt; p[1] += p[3] * dt; c.fillStyle = p[4] > 0.5 ? '#ffd23f' : '#ff7b2e'; U.circ(c, p[0], p[1], 3 + p[4] * 7); c.fill(); }
        },
      };
    },
  });
})();
