/* Retourne-Jetons (reversi) : encercler pour retourner. Habillage : plateau de galets, jardin sec. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const WG = [100, -25, 10, 5, 5, 10, -25, 100, -25, -45, 1, 1, 1, 1, -45, -25, 10, 1, 3, 2, 2, 3, 1, 10, 5, 1, 2, 1, 1, 2, 1, 5, 5, 1, 2, 1, 1, 2, 1, 5, 10, 1, 3, 2, 2, 3, 1, 10, -25, -45, 1, 1, 1, 1, -45, -25, 100, -25, 10, 5, 5, 10, -25, 100];
  function flips(b, k, w) { if (b[k] >= 0) return []; const x = k & 7, y = k >> 3, r = []; for (const [dx, dy] of D) { const l = []; let X = x + dx, Y = y + dy; while (X >= 0 && Y >= 0 && X < 8 && Y < 8 && b[Y * 8 + X] === 1 - w) { l.push(Y * 8 + X); X += dx; Y += dy; } if (l.length && X >= 0 && Y >= 0 && X < 8 && Y < 8 && b[Y * 8 + X] === w) r.push(...l); } return r; }
  const moves = (b, w) => { const l = []; for (let k = 0; k < 64; k++) if (b[k] < 0 && flips(b, k, w).length) l.push(k); return l; };
  const put = (b, k, w) => { const n = b.slice(); for (const f of flips(b, k, w)) n[f] = w; n[k] = w; return n; };
  function val(b, w) { let v = 0, n = 0; for (let k = 0; k < 64; k++) if (b[k] >= 0) { n++; v += b[k] === w ? WG[k] : -WG[k]; } if (n > 56) { v = 0; for (const q of b) if (q >= 0) v += q === w ? 12 : -12; return v; } return v + 6 * (moves(b, w).length - moves(b, 1 - w).length); }
  function search(b, w, d, a, z) { const l = moves(b, w); if (d <= 0 || !l.length) return val(b, w); l.sort((x, y) => WG[y] - WG[x]); for (const k of l) { const v = -search(put(b, k, w), 1 - w, d - 1, -z, -a); if (v > a) a = v; if (a >= z) break; } return a; }
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.b = Array(64).fill(-1); this.b[27] = this.b[36] = 1; this.b[28] = this.b[35] = 0; this.turn = 0; this.lm = -1; this.new(); }
    new() { this.mv = moves(this.b, this.turn); this.tm = this.cfg.turnTime; this.bt = U.rnd(0.8, 1.7); this.sc = [0, 1].map((w) => this.b.filter((q) => q === w).length); }
    play(k) { if (!this.mv.includes(k)) return; this.fl = flips(this.b, k, this.turn); this.b = put(this.b, k, this.turn); this.lm = k; this.ev('tock'); this.turn = 1 - this.turn; this.new(); if (!this.mv.length) { this.turn = 1 - this.turn; this.new(); if (!this.mv.length) return this.finish(); this.say(`${this.P[1 - this.turn].name} ne peut pas jouer et passe`); } }
    input(i, a) { if (a.t === 'p' && i === this.turn) this.play(a.k | 0); }
    step(dt) { this.tm -= dt; this.info = `${Math.max(0, Math.ceil(this.tm))} s`; if (this.tm <= 0) return this.play(U.pick(this.mv)); if (!this.bot(this.turn) || (this.bt -= dt) > 0) return; const lv = this.cfg.bot, w = this.turn; let k; if (lv === 0) k = U.pick(this.mv); else { let b = -1e9; for (const m of U.shuffle(this.mv.slice())) { const v = -search(put(this.b, m, w), 1 - w, lv === 1 ? 1 : 3, -1e9, -b) + (lv === 1 ? U.rnd(0, 18) : 0); if (v > b) { b = v; k = m; } } } this.play(k); }
    view() { return { b: this.b.map((q) => q + 1).join(''), m: this.mv, l: this.lm }; }
  }
  GM.engine('reversi', {
    create: (c, P) => new G(c, P), nocount: true, fixedOrder: true, hud: 'right', cursor: 'pointer', hz: 8,
    keys: 'Clique sur une case marquée : les galets adverses pris entre deux des tiens changent de couleur',
    theme: { bg: '#d8d3c4', fg: '#2f3a33', ac: '#7a4e8f', panel: 'rgba(250,248,240,.94)', font: "'Zen Maru Gothic',sans-serif", gfont: 'Zen+Maru+Gothic:wght@700', rad: '40px 34px 42px 30px' },
    client(C) {
      let v = null; const an = []; const S = 100; return {
        press(x, y) { if (!v || C.snap.tu !== C.me) return; const X = Math.floor(x / S), Y = Math.floor(y / S); if (X >= 0 && Y >= 0 && X < 8 && Y < 8) C.send({ t: 'p', k: Y * 8 + X }); },
        draw(c, w, h, g, dt) {
          v = g; c.fillStyle = '#d8d3c4'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,112,90,.22)'; c.lineWidth = 3; for (let r = 30; r < Math.max(w, h); r += 22) { U.circ(c, w * 0.12, h * 0.8, r); c.stroke(); } C.fit(c, 860, 860); c.translate(30, 30); C.cam.x += 30 * C.cam.s; C.cam.y += 30 * C.cam.s;
          c.fillStyle = 'rgba(40,50,40,.2)'; U.rr(c, -18, -12, 850, 850, 40); c.fill(); c.fillStyle = '#6f8f72'; U.rr(c, -25, -25, 850, 850, 40); c.fill(); c.strokeStyle = 'rgba(40,60,45,.45)'; c.lineWidth = 3; for (let k = 0; k <= 8; k++) { c.beginPath(); c.moveTo(k * S, 0); c.lineTo(k * S, 800); c.moveTo(0, k * S); c.lineTo(800, k * S); c.stroke(); }
          for (let k = 0; k < 64; k++) { const q = +g.b[k] - 1, x = ((k & 7) + 0.5) * S, y = ((k >> 3) + 0.5) * S; if (q < 0) { an[k] = undefined; if (g.m.includes(k) && C.snap.tu === C.me) { c.fillStyle = 'rgba(255,255,255,.35)'; U.circ(c, x, y, 13); c.fill(); } continue; } if (an[k] === undefined) an[k] = q; an[k] += U.clamp(q - an[k], -dt * 4, dt * 4); const s = Math.max(0.06, Math.abs(an[k] * 2 - 1)), col = an[k] > 0.5 ? '#f4f0e4' : '#333b46'; c.fillStyle = 'rgba(30,40,30,.35)'; c.beginPath(); c.ellipse(x + 4, y + 8, 41 * s, 38, 0, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.ellipse(x, y, 41 * s, 38, 0, 0, 7); c.fill(); c.fillStyle = C.P[an[k] > 0.5 ? 1 : 0].color; c.beginPath(); c.ellipse(x, y, 12 * s, 11, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(x - 12 * s, y - 15, 13 * s, 7, -0.5, 0, 7); c.fill(); if (k === g.l) { c.strokeStyle = '#ffd166'; c.lineWidth = 5; c.beginPath(); c.ellipse(x, y, 43 * s, 40, 0, 0, 7); c.stroke(); } }
        },
      };
    },
  });
})();
