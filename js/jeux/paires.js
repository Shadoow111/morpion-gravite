/* Paires Cachées : retrouver les cartes jumelles. Habillage : carreaux de faïence, motifs géométriques bleus et ocre. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, SIZES = { petit: [6, 4], moyen: [8, 5], grand: [10, 6] }, COL = ['#1f4e8c', '#c8792b', '#2f7d6b', '#a83232'];
  class G extends GM.Base {
    constructor(c, P) { super(c, P); [this.w, this.h] = SIZES[c.size]; const n = this.w * this.h / 2, k = U.shuffle(Array.from({ length: 32 }, (_, i) => i)).slice(0, n); this.c = U.shuffle([...k, ...k]); this.by = this.c.map(() => -1); this.op = []; this.w8 = 0; this.mem = P.map(() => new Map()); this.seen = 0; this.turn = this.nextTurn(-1); this.tm = 20; this.bt = 1; }
    /** Plus de cartes en pleine partie : les anciennes restent à leur place, les nouvelles paires arrivent autour. */
    live(k, v) {
      if (k !== 'size') return false; const [W, H] = SIZES[v], w = this.w, h = this.h; if (W === w) return true; if (W < w) return this.tropPetit();
      const dx = (W - w) >> 1, dy = (H - h) >> 1, lieu = (i) => i % w + dx + (Math.floor(i / w) + dy) * W, c = Array(W * H).fill(-1), by = c.slice(); this.c.forEach((q, i) => { c[lieu(i)] = q; by[lieu(i)] = this.by[i]; });
      const neuf = U.shuffle(Array.from({ length: 32 }, (_, i) => i).filter((q) => !this.c.includes(q))).slice(0, (W * H - w * h) / 2), l = U.shuffle([...neuf, ...neuf]); c.forEach((q, i) => { if (q < 0) c[i] = l.pop(); });
      this.c = c; this.by = by; this.op = this.op.map(lieu); this.mem = this.mem.map((m) => new Map([...m].map(([i, q]) => [lieu(i), q]))); this.w = W; this.h = H; this.say('De nouvelles cartes arrivent !'); return true;
    }
    flip(k) { if (this.w8 || !(k >= 0 && k < this.c.length) || this.by[k] >= 0 || this.op.includes(k)) return; this.op.push(k); this.ev('pop'); this.tm = Math.max(this.tm, 8); this.bt = U.rnd(0.6, 1.1); this.P.forEach((_, i) => { if (this.bot(i) && Math.random() < [0.3, 0.6, 0.93][this.cfg.bot]) this.mem[i].set(k, this.c[k]); }); if (this.op.length === 2) this.w8 = this.c[this.op[0]] === this.c[this.op[1]] ? 0.6 : 1.35; }
    input(i, a) { if (a.t === 'f' && i === this.turn) this.flip(a.k | 0); }
    pass() { this.op = []; this.turn = this.nextTurn(this.turn); this.tm = 20; this.bt = U.rnd(0.7, 1.3); }
    step(dt) {
      if (this.w8 > 0) { this.w8 -= dt; if (this.w8 > 0) return; this.w8 = 0; const [a, b] = this.op; if (this.c[a] === this.c[b]) { this.by[a] = this.by[b] = this.turn; this.sc[this.turn]++; this.ev('pick'); this.op = []; this.tm = 20; if (this.by.every((x) => x >= 0)) return this.finish(); } else this.pass(); return; }
      this.tm -= dt; this.info = `${Math.max(0, Math.ceil(this.tm))} s`; if (this.tm <= 0) return this.pass(); if (!this.bot(this.turn) || (this.bt -= dt) > 0) return;
      const m = this.mem[this.turn], free = this.c.map((_, i) => i).filter((i) => this.by[i] < 0 && !this.op.includes(i)), kn = free.filter((i) => m.has(i)); let k; if (this.op.length) k = kn.find((i) => this.c[i] === this.c[this.op[0]]); else k = kn.find((i) => kn.some((j) => j !== i && this.c[j] === this.c[i])); if (k === undefined) { const u = free.filter((i) => !m.has(i)); k = U.pick(u.length ? u : free); } this.flip(k);
    }
    drop(i) { if (i === this.turn) { this.w8 = 0; this.pass(); } }
    view() { return { w: this.w, h: this.h, c: this.c.map((v, i) => (this.by[i] >= 0 || this.op.includes(i) ? v : -1)), b: this.by }; }
  }
  /** 8 motifs × 4 couleurs. */
  function motif(c, v) { const f = v % 8; c.fillStyle = c.strokeStyle = COL[v >> 3]; c.lineWidth = 8; const r4 = (fn) => { for (let k = 0; k < 4; k++) { c.save(); c.rotate(k * Math.PI / 2); fn(); c.restore(); } }; if (f === 0) r4(() => { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(26, -14, 34, -34); c.quadraticCurveTo(12, -28, 0, 0); c.fill(); }); if (f === 1) { U.circ(c, 0, 0, 33); c.stroke(); U.circ(c, 0, 0, 14); c.fill(); } if (f === 2) { c.rotate(0.785); c.fillRect(-23, -23, 46, 46); c.fillStyle = '#fbf6ea'; c.fillRect(-10, -10, 20, 20); } if (f === 3) { c.beginPath(); for (let k = 0; k < 16; k++) c.lineTo(Math.cos(k * 0.3927) * (k % 2 ? 16 : 37), Math.sin(k * 0.3927) * (k % 2 ? 16 : 37)); c.fill(); } if (f === 4) for (const y of [-22, 0, 22]) { c.beginPath(); c.moveTo(-34, y); c.quadraticCurveTo(-17, y - 20, 0, y); c.quadraticCurveTo(17, y + 20, 34, y); c.stroke(); } if (f === 5) { c.fillRect(-9, -34, 18, 68); c.fillRect(-34, -9, 68, 18); } if (f === 6) for (const [x, y] of [[-20, -20], [20, -20], [0, 0], [-20, 20], [20, 20]]) { U.circ(c, x, y, 11); c.fill(); } if (f === 7) { c.beginPath(); c.moveTo(0, -34); c.lineTo(34, 28); c.lineTo(-34, 28); c.closePath(); c.fill(); c.fillStyle = '#fbf6ea'; U.circ(c, 0, 8, 11); c.fill(); } }
  GM.engine('paires', {
    create: (c, P) => new G(c, P), nocount: true, hud: 'right', pad: [48, 212, 44, 14], cursor: 'pointer', fixedOrder: true, hz: 10,
    keysT: 'Touche deux cartes. Une paire trouvée te fait rejouer',
    keys: 'Clique sur deux cartes. Une paire trouvée te fait rejouer',
    theme: { bg: '#e9dfc9', fg: '#1f2f4a', ac: '#c8792b', panel: 'rgba(255,252,243,.95)', font: "'Marcellus',serif", gfont: 'Marcellus', rad: '0px' },
    client(C) {
      let v = null, bg = null, an = []; return {
        press(x, y) { if (!v || C.snap.tu !== C.me) return; const X = Math.floor(x / 104), Y = Math.floor(y / 104); if (X >= 0 && Y >= 0 && X < v.w && Y < v.h) C.send({ t: 'f', k: Y * v.w + X }); },
        draw(c, w, h, g, dt) {
          if (v && v.c.length !== g.c.length) { an = []; g.c.forEach((q, i) => { an[i] = q >= 0 ? 1 : 0; }); } v = g; if (!bg) bg = U.bake(120, 120, (b) => { b.fillStyle = '#e9dfc9'; b.fillRect(0, 0, 120, 120); b.strokeStyle = 'rgba(31,78,140,.1)'; b.lineWidth = 3; for (const [x, y] of [[0, 0], [60, 0], [120, 0], [30, 60], [90, 60], [0, 120], [60, 120], [120, 120]]) { U.circ(b, x, y, 24); b.stroke(); } }); c.fillStyle = c.createPattern(bg, 'repeat'); c.fillRect(0, 0, w, h); C.fit(c, g.w * 104, g.h * 104 + 44); const [mx, my] = C.world(C.mx, C.my), hv = C.snap.tu === C.me ? Math.floor(my / 104) * g.w + Math.floor(mx / 104) : -1;
          g.c.forEach((q, i) => { const X = (i % g.w + 0.5) * 104, Y = (Math.floor(i / g.w) + 0.5) * 104, to = q >= 0 ? 1 : 0; if (q >= 0) an['v' + i] = q; an[i] = (an[i] || 0) + U.clamp(to - (an[i] || 0), -dt * 6, dt * 6); const a = an[i], s = Math.max(0.03, Math.abs(Math.cos(a * Math.PI))); c.save(); c.translate(X, Y); if (g.b[i] >= 0) c.globalAlpha = 0.62; c.scale(s, 1); if (i === hv && mx > 0 && mx < g.w * 104 && !to) c.translate(0, -4); c.fillStyle = 'rgba(31,47,74,.25)'; c.fillRect(-43, -40, 90, 90); if (a > 0.5) { c.fillStyle = '#fbf6ea'; c.fillRect(-46, -46, 92, 92); c.strokeStyle = g.b[i] >= 0 ? C.P[g.b[i]].color : '#1f2f4a'; c.lineWidth = g.b[i] >= 0 ? 7 : 2; c.strokeRect(-43, -43, 86, 86); motif(c, an['v' + i]); } else { c.fillStyle = '#1f4e8c'; c.fillRect(-46, -46, 92, 92); c.strokeStyle = '#fbf6ea'; c.lineWidth = 3; c.strokeRect(-39, -39, 78, 78); for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.beginPath(); c.arc(39, 39, 30, Math.PI, Math.PI * 1.5); c.stroke(); } U.circ(c, 0, 0, 7); c.fillStyle = '#c8792b'; c.fill(); } c.restore(); });
          c.fillStyle = '#1f2f4a'; c.font = '26px Marcellus,serif'; c.textAlign = 'center'; c.fillText(C.snap.tu === C.me ? 'À toi : retourne deux cartes' : `${C.name(C.snap.tu)} cherche…`, g.w * 52, g.h * 104 + 34);
        },
      };
    },
  });
})();
