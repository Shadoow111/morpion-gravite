/* Le Sol est en Lave : grimper plus vite que la lave. Habillage : appartement géant, meubles en guise de plateformes. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, K = GM.K, W = 940, E = 96;
  /** Même graine chez tous : inutile d'envoyer les plateformes. t : 0 meuble, 1 mobile, 2 fragile, 3 ressort */
  function tower(seed) { const r = U.seeded(seed), l = [{ x: W / 2, y: 0, w: W, t: 0 }]; let x = W / 2; for (let k = 1; k < 900; k++) { const d = Math.min(1, k / 90); x = U.clamp(x + (r() - 0.5) * 620, 90, W - 90); const q = r(); l.push({ x, y: -k * E, w: 190 - d * 85 + r() * 30, t: k < 4 ? 0 : q < 0.1 + d * 0.12 ? 1 : q < 0.24 + d * 0.22 ? 2 : q > 0.94 ? 3 : 0, p: r() * 6 }); if (r() < 0.45 - d * 0.25) { const X = x < W / 2 ? U.clamp(x + 330 + r() * 160, 90, W - 90) : U.clamp(x - 330 - r() * 160, 90, W - 90); l.push({ x: X, y: -k * E - 20 + r() * 40, w: 120, t: 0, p: 0 }); } } return l; }
  const px = (p, t) => (p.t === 1 ? U.clamp(p.x + Math.sin(t * 1.1 + p.p) * 130, 70, W - 70) : p.x);
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.seed = U.int(1, 1e6); this.T = tower(this.seed); this.lv = 330; this.br = {}; this.s = P.map((p, i) => ({ i, x: W * (i + 1) / (P.length + 1), y: 0, vx: 0, vy: 0, g: 0, j: 2, h: 0, cd: 0, st: 0, re: 0 })); }
    jump(s) { if (s.st > 0) return; if (s.g >= 0 || s.co > 0) { s.vy = -760; s.j = 1; s.g = -1; s.co = 0; } else if (s.j > 0) { s.vy = -690; s.j = 0; } else return; this.ev('jump', s.x, s.y); }
    shove(s) { if (s.cd > 0 || !this.cfg.push) return; s.cd = 1.5; let hit = false; for (const o of this.s) if (o !== s && !this.P[o.i].out && Math.abs(o.x - s.x) < 85 && Math.abs(o.y - s.y) < 55) { o.vx = Math.sign(o.x - s.x || 1) * 620; o.vy = Math.min(o.vy, -180); o.st = 0.35; o.g = -1; hit = true; } this.ev(hit ? 'hit' : 'tick', s.x, s.y, s.i); }
    input(i, a) { if (a.t === 'j') this.jump(this.s[i]); if (a.t === 'p') this.shove(this.s[i]); }
    botGo(s, dt) {
      const lv = this.cfg.bot; s.re -= dt; const cur = -s.y; const pick = (a, b, up) => { let r = null, m = 1e9; this.T.forEach((p, k) => { const e = -p.y; if (e < a || e > b || this.br[k] > 0.35) return; const v = Math.max(0, Math.abs(px(p, this.t) - s.x) - p.w / 2) - up * (e - cur); if (v < m) { m = v; r = p; } }); return r; };
      if (s.g >= 0 && (!s.t || s.re <= 0 || s.on !== s.g)) { s.on = s.g; s.t = pick(cur + 20, cur + 205, 0.5); s.re = 1.2; s.er = U.rnd(-1, 1) * [70, 32, 10][lv]; } else if (s.g < 0 && s.vy > 0 && s.j === 0 && s.t && s.y > s.t.y + 6) s.t = pick(cur - 420, cur - 8, 0.4);
      if (!s.t) return 0; const x = px(s.t, this.t + 0.3) + s.er, d = x - s.x - s.vx * 0.09; if (s.g >= 0) { const p = this.T[s.g], bord = p.w / 2 - (s.x - px(p, this.t)) * Math.sign(d) < 26; s.w = (s.w || 0) + dt; if (s.w > [0.42, 0.2, 0.06][lv] && (Math.abs(d) < 210 || bord)) { s.w = 0; this.jump(s); } } else if (s.vy > 40 && s.j > 0 && s.y > s.t.y - 24) this.jump(s); if (lv === 2 && Math.random() < 0.03 && s.cd <= 0 && this.s.some((o) => o !== s && !this.P[o.i].out && Math.abs(o.x - s.x) < 60 && Math.abs(o.y - s.y) < 40 && o.g < 0)) this.shove(s); return d > 12 ? K.R : d < -12 ? K.L : 0;
    }
    step(dt) {
      this.sp = (30 + this.t * 1.05) * this.cfg.lava; const top = Math.min(0, ...this.s.filter((s) => !this.P[s.i].out).map((s) => s.y)); this.lv = Math.min(this.lv - this.sp * dt, top + 1500); for (const k in this.br) this.br[k] += dt;
      for (const s of this.s) {
        const P = this.P[s.i]; if (P.out) continue; s.cd = Math.max(0, s.cd - dt); s.st = Math.max(0, s.st - dt); s.co = Math.max(0, (s.co || 0) - dt); const k = this.bot(s.i) ? this.botGo(s, dt) : P.k, dx = s.st > 0 ? 0 : (k & K.R ? 1 : 0) - (k & K.L ? 1 : 0); s.vx += (dx * 390 - s.vx) * (1 - Math.exp(-(s.g >= 0 ? 13 : s.st > 0 ? 1 : 7) * dt)); if (dx) s.f = dx;
        if (s.g >= 0) { const p = this.T[s.g], x = px(p, this.t); s.x += x - px(p, this.t - dt); if (Math.abs(s.x - x) > p.w / 2 + 10 || this.br[s.g] > 0.7) { s.g = -1; s.co = 0.09; } } s.x = U.clamp(s.x + s.vx * dt, 18, W - 18);
        if (s.g < 0) { const y0 = s.y; s.vy = Math.min(1000, s.vy + 2000 * dt); s.y += s.vy * dt; if (s.vy > 0) { const a = Math.max(0, Math.floor(-s.y / E * 1) - 2); for (let q = a; q < this.T.length; q++) { const p = this.T[q]; if (-p.y > -y0 + 30) { if (-p.y > -y0 + 200) break; continue; } if (y0 <= p.y + 1 && s.y >= p.y && Math.abs(px(p, this.t) - s.x) < p.w / 2 + 12 && !(this.br[q] > 0.7)) { s.y = p.y; s.j = 1; if (p.t === 3) { s.vy = -1230; this.ev('pop', s.x, s.y); } else { s.vy = 0; s.g = q; if (p.t === 2 && this.br[q] === undefined) this.br[q] = 0; } break; } } } }
        else s.y = this.T[s.g].y;
        s.h = Math.max(s.h, -s.y); this.sc[s.i] = Math.floor(s.h / 50); if (s.y > this.lv + 6) { P.out = true; this.ev('splash', s.x, this.lv); this.ev('bad'); this.say(`${P.name} touche la lave à ${this.sc[s.i]} m`); }
      }
      for (const k in this.br) if (this.br[k] > 5) delete this.br[k];
      this.info = `Lave : ${Math.round(this.sp / 5) / 10} m/s`; const al = this.active(); if (al.length <= (this.P.length > 1 ? 1 : 0)) this.finish(al.length ? `${this.P[al[0]].name} est le dernier debout !` : null);
    }
    view() { return { sd: this.seed, t: Math.round(this.t * 1000) / 1000, l: { i: 0, x: 0, y: Math.round(this.lv) }, p: this.s.map((s) => ({ i: s.i, x: U.r1(s.x), y: U.r1(s.y), f: s.f || 1, g: s.g >= 0 ? 1 : 0, c: s.cd > 0 ? 1 : 0 })), b: Object.keys(this.br).map((k) => [+k, U.r1(this.br[k])]) }; }
  }
  GM.engine('lave', {
    create: (c, P) => new G(c, P), lerp: ['p', 'l'], jump: 200, hud: 'left', pads: 'LRFE', tlabel: { F: 'Saut', E: 'Pousser' }, score: (s) => `${s} m`,
    keys: '{L}/{R} : courir. {F} ou {U} : sauter, deux fois de suite pour un double saut. {E} : pousser un voisin',
    theme: { bg: '#f7d9c4', fg: '#3a2338', ac: '#e8452c', panel: 'rgba(255,250,244,.93)', font: "'Lilita One',sans-serif", gfont: 'Lilita+One', rad: '16px 16px 16px 4px' },
    client(C) {
      let T = null, cy = 0, t = 0, pts = []; const COL = ['#4d7ea8', '#8a5a83', '#c76b4a', '#5b8c5a'];
      return {
        key(k, e) { if (e.repeat) return; if (k === 'F' || k === 'U') C.send({ t: 'j' }); if (k === 'E') C.send({ t: 'p' }); },
        fx(e) { if (e.s === 'splash') for (let i = 0; i < 16; i++) pts.push([e.x, e.y, U.rnd(-190, 190), U.rnd(-520, -120), 0.9]); if (e.s === 'hit') for (let i = 0; i < 8; i++) pts.push([e.x, e.y - 20, U.rnd(-260, 260), U.rnd(-200, 60), 0.4]); },
        draw(c, w, h, g, dt) {
          t += dt; if (!T) T = tower(g.sd); const me = C.me >= 0 && !C.snap.out[C.me] ? g.p[C.me] : g.p.filter((p) => !C.snap.out[p.i]).sort((a, b) => a.y - b.y)[0] || g.p[0]; cy += (me.y - cy) * (1 - Math.pow(0.004, dt)); const l = w > 760 ? 215 : 0, s = Math.min((w - l) / W, h / 640), H = h / s;
          c.fillStyle = '#f7d9c4'; c.fillRect(0, 0, w, h); c.save(); c.translate(l + (w - l - W * s) / 2, 0); c.scale(s, s); const y0 = cy - H * 0.55; c.translate(0, -y0);
          c.fillStyle = '#fbe6d6'; c.fillRect(0, y0, W, H); c.fillStyle = '#f3cdb3'; for (let x = 20; x < W; x += 94) c.fillRect(x, y0, 30, H); for (let k = Math.floor(y0 / 560); k * 560 < y0 + H; k++) { const X = k % 2 ? 160 : 660; c.fillStyle = '#b98b62'; c.fillRect(X, k * 560 + 60, 130, 160); c.fillStyle = ['#a9d6e5', '#ffe1a8', '#cdb4db'][((k % 3) + 3) % 3]; c.fillRect(X + 10, k * 560 + 70, 110, 140); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(X + 18, k * 560 + 78, 26, 124); c.fillStyle = 'rgba(58,35,56,.4)'; c.font = '24px "Lilita One",sans-serif'; c.textAlign = 'left'; c.fillText(`${Math.round(-k * 560 / 50)} m`, 8, k * 560); }
          const br = {}; for (const [k, v] of g.b) br[k] = v;
          T.forEach((p, k) => { if (p.y < y0 - 40 || p.y > y0 + H + 60 || br[k] > 0.7) return; const x = px(p, g.t), q = br[k] !== undefined ? Math.sin(t * 60) * 3 : 0; c.save(); c.translate(x + q, p.y); if (!k) { c.fillStyle = '#7b5237'; c.fillRect(-W / 2, 0, W, 900); c.fillStyle = '#93663f'; c.fillRect(-W / 2, 0, W, 14); } else if (p.t === 2) { c.fillStyle = '#d9b382'; U.rr(c, -p.w / 2, 0, p.w, 26, 3); c.fill(); c.fillStyle = '#c0935c'; c.fillRect(-14, 0, 28, 26); c.strokeStyle = '#a3773f'; c.lineWidth = 2; c.beginPath(); c.moveTo(-p.w / 3, 0); c.lineTo(-p.w / 3 + 10, 12); c.lineTo(-p.w / 3 + 3, 26); c.stroke(); } else if (p.t === 3) { c.fillStyle = '#3a2338'; c.fillRect(-p.w / 2, 13, p.w, 8); c.fillStyle = '#ff5d8f'; U.rr(c, -p.w / 2, 0, p.w, 14, 7); c.fill(); c.strokeStyle = '#3a2338'; c.lineWidth = 3; for (let z = -2; z <= 2; z++) { c.beginPath(); c.arc(z * p.w / 6, 24, 7, 0, 7); c.stroke(); } } else { const b = COL[k % 4]; c.fillStyle = U.shade(b, -0.3); c.fillRect(-p.w / 2 + 9, 12, 9, 26); c.fillRect(p.w / 2 - 18, 12, 9, 26); c.fillStyle = b; U.rr(c, -p.w / 2, 0, p.w, 22, 9); c.fill(); c.fillStyle = U.shade(b, 0.28); U.rr(c, -p.w / 2 + 5, 3, p.w - 10, 6, 3); c.fill(); if (p.t === 1) { c.fillStyle = '#fff'; c.font = '15px sans-serif'; c.textAlign = 'center'; c.fillText('◀ ▶', 0, 18); } } c.restore(); });
          for (const p of g.p) { if (C.snap.out[p.i]) continue; const col = C.P[p.i].color; c.save(); c.translate(p.x, p.y); if (!p.g) c.scale(0.92, 1.08); c.fillStyle = '#3a2338'; const k = p.g ? Math.sin(p.x / 9) * 4 : 3; U.rr(c, -11, -9 + k / 2, 9, 9 - k / 2, 3); c.fill(); U.rr(c, 2, -9 - k / 2, 9, 9 + k / 2, 3); c.fill(); c.fillStyle = col; U.rr(c, -16, -40, 32, 33, 12); c.fill(); c.fillStyle = '#ffe3cf'; U.rr(c, -11 + p.f * 3, -35, 22, 14, 6); c.fill(); c.fillStyle = '#3a2338'; U.circ(c, -4 + p.f * 5, -28, 2.6); c.fill(); U.circ(c, 4 + p.f * 5, -28, 2.6); c.fill(); if (p.c) { c.fillStyle = col; U.circ(c, p.f * 24, -20, 7); c.fill(); } const ch = GM.Skins.de('chapeau', C.P[p.i]); GM.Skins.chapeau(c, ch, 0, -25, 16, col); c.restore(); const hn = p.y - 47 - GM.Skins.haut(ch, 16); c.font = '15px "Lilita One",sans-serif'; c.textAlign = 'center'; c.fillStyle = '#3a2338'; c.fillText(C.name(p.i), p.x, hn); }
          const y = g.l.y; c.fillStyle = '#ffb703'; c.beginPath(); c.moveTo(0, y + 900); for (let x = 0; x <= W; x += 20) c.lineTo(x, y - 6 + Math.sin(x / 45 + t * 2.4) * 8); c.lineTo(W, y + 900); c.fill(); c.fillStyle = '#e8452c'; c.beginPath(); c.moveTo(0, y + 900); for (let x = 0; x <= W; x += 20) c.lineTo(x, y + 12 + Math.sin(x / 60 - t * 1.8) * 9); c.lineTo(W, y + 900); c.fill(); c.fillStyle = '#ff7b2e'; for (let k = 0; k < 12; k++) { const q = (t * 0.5 + k * 0.37) % 1; U.circ(c, (k * 173) % W, y + 90 - q * 70, 10 * q); c.fill(); }
          pts = pts.filter((p) => (p[4] -= dt) > 0); c.fillStyle = '#ff7b2e'; for (const p of pts) { p[3] += 900 * dt; p[0] += p[2] * dt; p[1] += p[3] * dt; U.circ(c, p[0], p[1], 6 * p[4] + 2); c.fill(); }
          if (y > y0 + H) { c.fillStyle = '#e8452c'; c.font = '22px "Lilita One",sans-serif'; c.textAlign = 'center'; c.fillText(`▼ lave à ${Math.round((y - me.y) / 50)} m`, W / 2, y0 + H - 62 / s); } c.restore();
        },
      };
    },
  });
})();
