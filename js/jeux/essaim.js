/* Escadre Stellaire : vagues de vaisseaux ennemis. Coop, chacun pour soi ou équipes. Habillage : bande dessinée, nébuleuse turquoise. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, K = GM.K, W = 1000, H = 640;
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.coop = c.mode === 'coop'; this.s = P.map((p, i) => ({ i, x: W * (i + 1) / (P.length + 1), y: H - 60, st: 0, inv: 2, cd: 0 })); this.sh = []; this.al = []; this.eb = []; this.id = 0; this.life = 3 + P.length; this.wave = 0; this.wt = 0; this.br = 1.5; this.nx = 0; }
    step(dt) {
      if (this.br > 0) { this.br -= dt; if (this.br <= 0) { this.wave++; this.wt = this.cfg.waveDur; this.nx = 0; this.say(`Vague ${this.wave}`); } } else {
        this.wt -= dt; this.nx -= dt; if (this.wt > 0 && this.nx <= 0) { this.nx = U.rnd(0.7, 1.5) / (this.cfg.spawnRate * (1 + this.wave * 0.13) * (0.7 + this.active().length * 0.18)); const r = Math.random(), k = r < 0.08 + this.wave * 0.01 ? 2 : r < 0.5 ? 1 : 0; this.al.push({ i: ++this.id, k, x: U.rnd(50, W - 50), y: -30, hp: k === 2 ? 3 : 1, p: U.rnd(0, 6), t: U.rnd(1, 3), r: k === 2 ? 34 : 20 }); }
        if (this.wt <= 0 && !this.al.length) { if (this.wave >= this.cfg.waves) return this.coop ? this.finish(`Flotte ennemie repoussée, ${this.sc.reduce((a, b) => a + b, 0)} points !`) : this.finish(); this.br = 2.5; }
      }
      this.info = `Vague ${Math.max(1, this.wave)}/${this.cfg.waves}` + (this.coop ? ` · ${'♥'.repeat(Math.max(0, this.life))}` : '');
      for (const s of this.s) {
        const P = this.P[s.i]; if (P.out) continue; s.st = Math.max(0, s.st - dt); s.inv = Math.max(0, s.inv - dt); s.cd -= dt; let b = P.k; if (this.bot(s.i)) { const l = this.cfg.bot; const pr = (p) => Math.abs(p.x - s.x) - p.y * 0.5 + this.s.filter((q) => q !== s && !this.P[q.i].out && Math.abs(q.x - p.x) < Math.abs(s.x - p.x)).length * 160, a = this.al.slice().sort((p, q) => pr(p) - pr(q))[0], d = this.eb.find((e) => Math.abs(e.x - s.x) < 34 && s.y - e.y < 170 && e.y < s.y); b = d && l && s.inv <= 0 ? (s.x < 90 ? K.R : s.x > W - 90 ? K.L : d.x > s.x ? K.L : K.R) : a ? U.bits((a.x - s.x) / 30, 0) : 0; const mate = this.s.some((q) => q !== s && !this.P[q.i].out && Math.abs(q.x - s.x) < 26 && q.y < s.y - 20); if (a && Math.abs(a.x - s.x) < 34 && !mate && Math.random() < [0.05, 0.12, 0.3][l]) b |= K.F; }
        const [dx, dy] = U.dir(b); s.x = U.clamp(s.x + dx * 330 * dt, 24, W - 24); s.y = U.clamp(s.y + dy * 260 * dt, H * 0.45, H - 28);
        if (b & K.F && s.cd <= 0 && s.st <= 0 && this.sh.filter((q) => q.o === s.i).length < this.cfg.maxShots) { s.cd = 0.17; this.sh.push({ i: ++this.id, o: s.i, x: s.x, y: s.y - 24 }); this.ev('shot', s.x, s.y); }
      }
      for (const q of this.sh) { q.y -= 620 * dt; for (const a of this.al) if (!q.z && Math.hypot(a.x - q.x, a.y - q.y) < a.r + 5) { q.z = 1; if (--a.hp <= 0) { this.sc[q.o] += [10, 15, 50][a.k]; this.ev('boom', a.x, a.y, a.k); } else this.ev('hit', a.x, a.y); } for (const s of this.s) if (!q.z && s.i !== q.o && !this.P[s.i].out && Math.hypot(s.x - q.x, s.y - q.y) < 22) { q.z = 1; s.st = 2; this.ev('bad', s.x, s.y); } }
      this.sh = this.sh.filter((q) => !q.z && q.y > -20);
      const T = this.s.filter((s) => !this.P[s.i].out);
      for (const a of this.al) {
        a.p += dt; const t = T.slice().sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0]; if (!t) break; const v = 1 + this.wave * 0.05;
        if (a.k === 0) { a.y += (a.y < 150 ? 85 : 7) * v * dt; a.x += Math.cos(a.p * 1.4) * 90 * dt; } else { const d = Math.hypot(t.x - a.x, t.y - a.y) || 1, sp = (a.k === 1 ? 118 : 50) * v; a.x += (t.x - a.x) / d * sp * dt + Math.sin(a.p * 5) * 50 * dt; a.y += Math.max(0.35, (t.y - a.y) / d) * sp * dt; }
        a.x = U.clamp(a.x, 20, W - 20); a.t -= dt; if (a.k !== 1 && a.t <= 0 && a.y > 0) { a.t = U.rnd(1.6, 3.2) / v; const d = Math.hypot(t.x - a.x, t.y - a.y) || 1; this.eb.push({ i: ++this.id, x: a.x, y: a.y, vx: (t.x - a.x) / d * 240, vy: (t.y - a.y) / d * 240 }); }
        for (const s of T) if (Math.hypot(s.x - a.x, s.y - a.y) < a.r + 14) { this.hurt(s); a.hp = a.k === 2 ? a.hp - 1 : 0; a.y -= 60; } if (a.y > H + 20) { a.hp = 0; if (this.coop) { this.life--; this.ev('bad', a.x, H); } }
      }
      this.al = this.al.filter((a) => a.hp > 0); for (const e of this.eb) { e.x += e.vx * dt; e.y += e.vy * dt; for (const s of T) if (!e.z && Math.hypot(s.x - e.x, s.y - e.y) < 18) { e.z = 1; this.hurt(s); } } this.eb = this.eb.filter((e) => !e.z && e.y < H + 20 && e.x > -20 && e.x < W + 20 && e.y > -40);
      if (this.coop && this.life <= 0) this.finish(`La flotte ennemie passe à la vague ${this.wave}…`);
    }
    hurt(s) { if (s.inv > 0) return; s.inv = 2.5; this.ev('bad', s.x, s.y); if (this.coop) this.life--; else this.sc[s.i] = Math.max(0, this.sc[s.i] - 20); }
    view() { const f = (o) => ({ i: o.i, x: U.r1(o.x), y: U.r1(o.y) }); return { p: this.s.map((s) => Object.assign(f(s), { s: U.r1(s.st), v: s.inv > 0 ? 1 : 0 })), s: this.sh.map((q) => Object.assign(f(q), { o: q.o })), e: this.al.map((a) => Object.assign(f(a), { k: a.k, h: a.hp })), t: this.eb.map(f) }; }
  }
  GM.engine('essaim', {
    create: (c, P) => new G(c, P), lerp: ['p', 's', 'e', 't'], hud: 'top', pads: 'UDLRF', tlabel: { F: 'Feu' }, wide: true, pad: [66, 10, 46, 10],
    keys: '{MOVE} : voler. {F} : tirer. Toucher un autre joueur bloque ses tirs 2 s',
    theme: { bg: '#062f3a', fg: '#fff', ac: '#ffde59', panel: '#0b4a59', font: "'Bangers',cursive", gfont: 'Bangers', rad: '6px' },
    client(C) {
      let t = 0, ex = []; const st = Array.from({ length: 110 }, (_, i) => [Math.random() * W, Math.random() * H, 20 + i % 4 * 45, 1 + i % 4 * 0.8]); const O = (c, l = 3) => { c.strokeStyle = '#04141a'; c.lineWidth = l; c.stroke(); };
      return {
        fx(e) { if (e.s === 'boom') ex.push([e.x, e.y, 0.45, 30 + (e.d || 0) * 14]); },
        draw(c, w, h, g, dt) {
          t += dt; c.fillStyle = '#04222b'; c.fillRect(0, 0, w, h); C.fit(c, W, H); c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0a5a6b'); gr.addColorStop(0.6, '#0b3a5c'); gr.addColorStop(1, '#1a2350'); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(120,240,220,.09)'; for (let i = 0; i < 6; i++) { U.circ(c, (i * 211) % W, (t * 12 + i * 170) % (H + 300) - 150, 110 + i * 14); c.fill(); } c.fillStyle = '#fff'; for (const s of st) { s[1] += s[2] * dt; if (s[1] > H) { s[1] = 0; s[0] = Math.random() * W; } c.globalAlpha = 0.3 + s[3] * 0.18; c.fillRect(s[0], s[1], s[3], s[3] * 2.5); } c.globalAlpha = 1;
          for (const q of g.s) { c.fillStyle = C.P[q.o].color; U.rr(c, q.x - 3.5, q.y - 12, 7, 22, 3); c.fill(); O(c, 2); }
          for (const e of g.t) { c.fillStyle = '#c9ff4d'; c.beginPath(); c.arc(e.x, e.y, 7, 0, 7); c.fill(); O(c, 2.5); }
          for (const a of g.e) {
            c.save(); c.translate(a.x, a.y); const f = Math.sin(t * 40 + a.i) * 5, fl = (x, y, l) => { c.fillStyle = '#ffb347'; c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x, y - l - f); c.lineTo(x + 5, y); c.fill(); }, pl = (col, P, l) => { c.fillStyle = col; c.beginPath(); P.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); O(c, l); };
            if (a.k === 0) { // canonnière : deux nacelles et un cockpit
              fl(-15, -14, 12); fl(15, -14, 12); pl('#6a4bc4', [[-22, -14], [-9, -14], [-8, 12], [-14, 20], [-21, 12]]); pl('#6a4bc4', [[22, -14], [9, -14], [8, 12], [14, 20], [21, 12]]); pl('#a88bff', [[-9, -12], [9, -12], [11, 8], [5, 19], [-5, 19], [-11, 8]]); c.fillStyle = '#dff6ff'; c.beginPath(); c.ellipse(0, 6, 5.5, 8, 0, 0, 7); c.fill(); O(c, 2); c.fillStyle = '#c9ff4d'; c.fillRect(-17, 14, 4, 9); c.fillRect(13, 14, 4, 9);
            } else if (a.k === 1) { // intercepteur : aile delta
              fl(0, -16, 18); pl('#c92f49', [[0, 24], [-24, -13], [-10, -9], [0, -16], [10, -9], [24, -13]]); pl('#ff7d90', [[0, 24], [-7, -8], [0, -14], [7, -8]], 2); c.fillStyle = '#fff'; c.fillRect(-19, -10, 8, 3); c.fillRect(11, -10, 8, 3); c.fillStyle = '#10222b'; c.beginPath(); c.ellipse(0, 6, 3, 6, 0, 0, 7); c.fill();
            } else { // croiseur blindé
              c.scale(1.7, 1.7); for (const x of [-13, 0, 13]) fl(x, -17, 9); pl('#d97a1e', [[-19, -17], [19, -17], [24, 0], [16, 17], [-16, 17], [-24, 0]]); pl('#ffb648', [[-10, -13], [10, -13], [13, 2], [7, 20], [-7, 20], [-13, 2]], 2.5); c.fillStyle = '#7a3f0a'; c.fillRect(-20, -3, 7, 5); c.fillRect(13, -3, 7, 5); c.fillStyle = '#c9f3ff'; for (const x of [-5, 0, 5]) c.fillRect(x - 1.7, 6, 3.4, 5); pl('#8a4a10', [[-4, 18], [4, 18], [3, 25], [-3, 25]], 2);
            }
            c.restore(); if (a.k === 2) { c.fillStyle = '#04141a'; c.fillRect(a.x - 26, a.y - 48, 52, 8); c.fillStyle = '#ffde59'; c.fillRect(a.x - 24, a.y - 46, 48 * a.h / 3, 4); }
          }
          for (const s of g.p) { const P = C.P[s.i]; if (P.out || (s.v && t * 10 % 2 < 0.8)) continue; c.save(); c.translate(s.x, s.y); c.fillStyle = '#ffde59'; c.beginPath(); c.moveTo(-7, 16); c.lineTo(0, 28 + Math.sin(t * 40) * 6); c.lineTo(7, 16); c.fill(); c.fillStyle = s.s ? '#7c8a91' : P.color; c.beginPath(); c.moveTo(0, -24); c.quadraticCurveTo(12, -6, 10, 6); c.lineTo(23, 17); c.lineTo(8, 16); c.lineTo(-8, 16); c.lineTo(-23, 17); c.lineTo(-10, 6); c.quadraticCurveTo(-12, -6, 0, -24); c.fill(); O(c); c.fillStyle = '#d8fbff'; U.circ(c, 0, -3, 5.5); c.fill(); O(c, 2); if (s.i === C.me) { c.fillStyle = '#ffde59'; c.beginPath(); c.moveTo(-6, 34); c.lineTo(6, 34); c.lineTo(0, 27); c.fill(); } if (s.s) { c.font = '18px Bangers,cursive'; c.textAlign = 'center'; c.fillStyle = '#ffde59'; c.fillText(`BLOQUÉ ${Math.ceil(s.s)}`, 0, -32); } c.restore(); }
          ex = ex.filter((e) => (e[2] -= dt) > 0); for (const e of ex) { const k = 1 - e[2] / 0.45, r = e[3] * (0.4 + k); c.save(); c.translate(e[0], e[1]); c.globalAlpha = 1 - k * k; c.fillStyle = '#ffde59'; c.beginPath(); for (let i = 0; i < 20; i++) { const q = i % 2 ? r * 0.55 : r; c.lineTo(Math.cos(i * 0.314) * q, Math.sin(i * 0.314) * q); } c.closePath(); c.fill(); O(c); if (e[3] > 40) { c.fillStyle = '#ff5d73'; c.font = '28px Bangers,cursive'; c.textAlign = 'center'; c.fillText('BOUM !', 0, 9); } c.restore(); }
          c.restore(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(0, 0, W, H);
        },
      };
    },
  });
})();
