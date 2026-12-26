/* Tetris : un seul puits pour tous, chacun pose sa pièce à son tour. Le mode Duel (un puits chacun) est dans js/jeux/briques-duel.js.
   Pièces de 3 à 5 cases propres à ce jeu. Habillage : chantier, plan d'architecte et vraies briques. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, K = GM.K;
  const SH = [[[0, 0], [1, 0], [2, 0]], [[0, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [0, 1], [1, 1], [2, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]]];
  const COURT = { passe: 'Passe', nausee: 'Nausée', gros: 'Géant', mini: 'Mini', bombe: 'Bombe', bouclier: 'Bouclier' }; // sous l'icône, sur téléphone
  const BON = { passe: ['⏭', 'Le joueur suivant passe son tour'], nausee: ['🤢', 'Le puits tangue pour les autres'], gros: ['🍔', 'Pièce énorme pour le suivant'], mini: ['🤏', 'Ta pièce devient minuscule'], bombe: ['💣', 'Ta pièce explose en se posant'], bouclier: ['🛡', 'Protège du prochain mauvais coup'] };
  const rot = (c) => { const n = c.map(([x, y]) => [-y, x]), mx = Math.min(...n.map((p) => p[0])), my = Math.min(...n.map((p) => p[1])); return n.map(([x, y]) => [x - mx, y - my]); };
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.C = c.cols; this.R = c.rows; this.LIM = 5; this.g = Array.from({ length: this.R }, () => Array(this.C).fill(0)); this.inv = P.map(() => []); this.sh = P.map(() => 0); this.sk = P.map(() => 0); this.big = P.map(() => 0); this.nau = 0; this.box = null; this.tours = 0; this.turn = P.length - 1; this.next(); }
    next() {
      const n = this.nextTurn(this.turn); if (n < 0) return this.finish(); if (n <= this.turn) { this.tours++; if (this.tours % 3 === 0) this.rise(); if (this.tours > this.cfg.maxTours) return this.finish(); } this.turn = n;
      if (this.over) return; if (this.nau && this.nau - 1 === n) this.nau = 0;
      if (this.sk[n]) { this.sk[n] = 0; this.say(`${this.P[n].name} passe son tour`); this.skips = (this.skips || 0) + 1; if (this.skips < 9) return this.next(); } this.skips = 0;
      let s = U.pick(SH).map((q) => q.slice()); if (this.big[n]) { this.big[n] = 0; s = s.flatMap(([x, y]) => [[x * 2, y * 2], [x * 2 + 1, y * 2], [x * 2, y * 2 + 1], [x * 2 + 1, y * 2 + 1]]).filter(([x]) => x < this.C); }
      this.p = { c: s, x: Math.floor(this.C / 2) - 1, y: 0 }; this.ph = 'choix'; this.pt = 0; this.ac = 0; this.bomb = false; this.plan = null; this.info = `Tour ${this.tours + 1}/${this.cfg.maxTours}`;
      if (this.cfg.bonusOn && !this.box && Math.random() * 100 < this.cfg.bonusRate) { const x = U.int(0, this.C - 1), h = this.top(x); if (h > this.LIM + 2) this.box = { x, y: U.int(Math.max(this.LIM + 1, h - 4), h - 1) }; }
    }
    /** Puits agrandi ou rétréci en pleine partie : les briques déjà posées restent en bas à gauche. */
    live(k, v) {
      if (k === 'cols') { this.C = v; this.g = this.g.map((l) => Array.from({ length: v }, (_, x) => l[x] || 0)); } else if (k === 'rows') { while (this.g.length < v) this.g.unshift(Array(this.C).fill(0)); while (this.g.length > v) this.g.shift(); if (this.box) this.box.y += v - this.R; this.R = v; } else return false;
      if (this.box && (this.box.x >= this.C || this.box.y <= this.LIM)) this.box = null; if (this.p) { this.p.x = Math.floor(this.C / 2) - 1; this.p.y = 0; this.ph = 'choix'; this.pt = 0; this.plan = null; } return true;
    }
    top(x) { for (let y = 0; y < this.R; y++) if (this.g[y][x]) return y; return this.R; }
    free(c, x, y) { return c.every(([a, b]) => { const X = x + a, Y = y + b; return X >= 0 && X < this.C && Y < this.R && (Y < 0 || !this.g[Y][X]); }); }
    rise() { const h = U.int(0, this.C - 1); this.g.shift(); this.g.push(Array.from({ length: this.C }, (_, x) => (x === h ? 0 : 99))); if (this.box) this.box.y--; this.say('Le sol monte d’une ligne !'); }
    move(d) { if (this.free(this.p.c, this.p.x + d, this.p.y)) { this.p.x += d; this.grab(); } }
    turnP() { const c = rot(this.p.c); for (const d of [0, -1, 1, -2, 2]) if (this.free(c, this.p.x + d, this.p.y)) { this.p.c = c; this.p.x += d; this.ev('tick'); return; } }
    grab() { const b = this.box; if (b && this.ph === 'chute' && this.p.c.some(([x, y]) => this.p.x + x === b.x && this.p.y + y === b.y)) { this.box = null; const k = U.pick(Object.keys(BON)); if (this.inv[this.turn].length < 3) { this.inv[this.turn].push(k); this.ev('pick'); this.say(`${this.P[this.turn].name} gagne ${BON[k][0]}`); } } }
    input(i, a) {
      if (i !== this.turn || !this.p) return; if (this.ph === 'choix' && !this.cfg.choix && a.t !== 'b') return;
      if (a.t === 'm') this.move(a.d < 0 ? -1 : 1); else if (a.t === 'r') this.turnP(); else if (a.t === 'go' && this.ph === 'choix') { this.ph = 'chute'; this.ac = 0; } else if (a.t === 'x' && this.ph === 'choix' && U.num(a.x)) { const w = Math.max(...this.p.c.map((q) => q[0])) + 1; this.p.x = U.clamp(Math.round(a.x - w / 2), 0, this.C - w); } else if (a.t === 'b') this.use(i, a.k | 0);
    }
    use(i, k) {
      const b = this.inv[i][k]; if (!b) return; this.inv[i].splice(k, 1); const n = this.nextTurn(i); this.say(`${this.P[i].name} utilise ${BON[b][0]}`); this.ev('pick');
      if ((b === 'passe' || b === 'gros') && this.sh[n]) { this.sh[n] = 0; this.say(`Le bouclier de ${this.P[n].name} le protège`); return; }
      if (b === 'passe') this.sk[n] = 1; if (b === 'gros') this.big[n] = 1; if (b === 'nausee') this.nau = i + 1; if (b === 'mini') { this.p.c = [[0, 0], [1, 0]]; if (!this.free(this.p.c, this.p.x, this.p.y)) this.p.c = [[0, 0]]; } if (b === 'bombe') this.bomb = true; if (b === 'bouclier') this.sh[i] = 1;
    }
    step(dt) {
      this.pt += dt; const i = this.turn, P = this.P[i], bot = this.bot(i);
      if (this.ph === 'choix' && !this.cfg.choix) { if (this.pt > 0.2) { if (bot) this.think(); this.ph = 'chute'; this.ac = 0; } return; }
      if (this.ph === 'choix') { if (bot) { if (this.pt > 0.7) { this.think(); this.ph = 'chute'; this.ac = 0; } } else if (this.pt > 8) this.ph = 'chute'; return; }
      if (this.ph === 'pause') { if (this.pt > (this.cfg.choix ? 0.35 : 0.12)) this.next(); return; }
      if (bot && this.plan && (this.bt = (this.bt || 0) + dt) > 0.09) { this.bt = 0; const d = this.plan.x - this.p.x; if (d) { const x = this.p.x; this.move(Math.sign(d)); if (x === this.p.x) this.plan = null; } }
      const v = (P.k & K.D) || (bot && this.p.y > 2 && (!this.plan || this.plan.x === this.p.x)) ? 28 : 3.2 * this.cfg.fallSpeed; this.ac += dt * v;
      while (this.ac >= 1) { this.ac -= 1; if (this.free(this.p.c, this.p.x, this.p.y + 1)) { this.p.y++; this.grab(); } else { this.lock(); break; } }
    }
    think() {
      const i = this.turn, lv = this.cfg.bot; if (this.inv[i].length && Math.random() < 0.6) this.use(i, 0); let best = null, c = this.p.c;
      for (let r = 0; r < 4; r++) { for (let x = 0; x < this.C; x++) { if (!this.free(c, x, 0)) continue; let y = 0; while (this.free(c, x, y + 1)) y++; const g = this.g.map((l) => l.slice()); let hi = this.R; for (const [a, b] of c) { g[y + b][x + a] = 1; hi = Math.min(hi, y + b); } let lines = 0, holes = 0; for (const l of g) if (l.every(Boolean)) lines++; for (let X = 0; X < this.C; X++) { let s = false; for (let Y = 0; Y < this.R; Y++) { if (g[Y][X]) s = true; else if (s) holes++; } } const sc = lines * 9 + hi * 0.9 - holes * 3.2 - (hi < this.LIM ? 60 : 0) + (this.box && this.box.x >= x && this.box.x < x + 2 ? 2 : 0) + U.rnd(0, [14, 5, 0.5][lv]); if (!best || sc > best.sc) best = { sc, x, c }; } c = rot(c); }
      if (best) { this.p.c = best.c; if (!this.free(best.c, this.p.x, 0)) this.p.x = best.x; this.plan = best; }
    }
    lock() {
      const i = this.turn, p = this.p; let out = false; const low = Math.max(...Array.from({ length: this.C }, (_, x) => this.top(x))); this.ev('hit');
      let lost = 0; for (const [a, b] of p.c) { const x = p.x + a, y = p.y + b; if (y < 0) { out = true; continue; } if (this.cfg.antiTower && low - y > 8) { lost++; continue; } this.g[y][x] = i + 1; if (y < this.LIM) out = true; }
      if (lost) this.say('Anti-tour : les briques trop hautes s’effritent');
      if (this.bomb) { const [a, b] = p.c[0]; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y < 6 && this.g[p.y + b + y] && this.g[p.y + b + y][p.x + a + x]) this.g[p.y + b + y][p.x + a + x] = 0; this.ev('boom'); out = p.c.some(([X, Y]) => p.y + Y >= 0 && p.y + Y < this.LIM && this.g[p.y + Y][p.x + X]); }
      const full = this.g.map((l, y) => (l.every(Boolean) ? y : -1)).filter((y) => y >= 0);
      if (full.length) { for (const y of full) { this.g.splice(y, 1); this.g.unshift(Array(this.C).fill(0)); if (this.box && this.box.y < y) this.box.y++; } const s = full.length * full.length * 100; this.sc[i] += s; this.say(`${this.P[i].name} : ${full.length} ligne${full.length > 1 ? 's' : ''}, +${s}`); this.ev('win'); out = this.g.slice(0, this.LIM).some((l) => l.some(Boolean)); }
      if (this.box && this.g[this.box.y] && this.g[this.box.y][this.box.x]) this.box = null;
      this.sc[i] += 5;
      if (out) { this.P[i].out = true; this.say(`${this.P[i].name} dépasse la limite : éliminé !`); this.ev('bad'); for (let k = 0; k < 6; k++) { this.g.pop(); this.g.unshift(Array(this.C).fill(0)); } this.box = null; const l = this.active(); if (l.length <= 1) { if (l.length) this.sc[l[0]] += 500; return this.finish(); } }
      this.p = null; this.ph = 'pause'; this.pt = 0;
    }
    drop(i) { if (i === this.turn) { this.p = null; this.ph = 'pause'; this.pt = 0; } }
    view(i) { return { g: this.g.map((l) => l.map((v) => (v === 99 ? 'x' : v.toString(36))).join('')), p: this.p, ph: this.ph, bx: this.box, inv: this.inv, sh: this.sh, n: this.nau && this.nau - 1 !== i ? 1 : 0, b: this.bomb ? 1 : 0, l: this.LIM }; }
  }
  GM.engine('briques', {
    create: (c, P) => (c.mode === 'puits' ? GM.TetrisDuel.create(c, P) : new G(c, P)), selon: (c) => (c.mode === 'puits' ? GM.TetrisDuel.fiche : null), hud: 'right', perPlayer: true, pads: 'UDLRF', tlabel: { F: 'Tourner' }, pad4: true, fixedOrder: true, pad: [26, 230, 50, 60],
    keysT: '[◀ ▶] : diriger la pièce. [▼] : accélérer. [▲] ou [Tourner] : tourner. Touche un bonus pour l’utiliser. Si l’hôte laisse choisir le point de chute : touche la colonne voulue',
    keys: '{L}/{R} : diriger la pièce, {D} : accélérer, {U}, {F} ou clic : tourner. [1][2][3] : bonus. Si l’hôte laisse choisir le point de chute : souris puis clic',
    theme: { bg: '#1f4e79', fg: '#eef6ff', ac: '#ffb703', panel: 'rgba(16,46,78,.92)', font: "'Share Tech Mono',monospace", gfont: 'Share+Tech+Mono', rad: '0px' },
    client(C) {
      if (C.cfg.mode === 'puits') return GM.TetrisDuel.client(C);
      let v = null, t = 0, sig = ''; const S = 30; const my = () => v && C.snap.tu === C.me && v.p; C.ui.innerHTML = '<div class="bon"></div>'; const bar = C.ui.firstChild;
      return {
        press(x, y, b) { if (!my()) return; if (v.ph === 'choix') { C.send({ t: 'x', x: x / S }); C.send({ t: 'go' }); } else C.send({ t: 'r' }); },
        moved(x) { if (my() && v.ph === 'choix' && C.cfg.choix) { const q = Math.round(x / S); if (q !== this.lx) { this.lx = q; C.send({ t: 'x', x: x / S }); } } },
        key(k, e) { if (!my()) return; if (k === 'L' || k === 'R') C.send({ t: 'm', d: k === 'L' ? -1 : 1 }); if (k === 'U' && !e.repeat) C.send({ t: 'r' }); if ((k === 'F' || (k === 'D' && v.ph === 'choix')) && !e.repeat) C.send({ t: v.ph === 'choix' ? 'go' : 'r' }); const m = /^Digit([1-3])$/.exec(k); if (m) C.send({ t: 'b', k: m[1] - 1 }); },
        draw(c, w, h, g, dt) {
          v = g; t += dt; const n = g.g[0].length, r = g.g.length; c.fillStyle = '#1f4e79'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(200,225,255,.1)'; c.lineWidth = 1; for (let x = 0; x < w; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y < h; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
          C.fit(c, n * S, r * S); if (g.n) { c.translate(n * S / 2, r * S / 2); c.rotate(Math.sin(t * 1.7) * 0.12); c.transform(1, Math.sin(t * 2.3) * 0.08, Math.sin(t * 1.9) * 0.1, 1, 0, 0); c.translate(-n * S / 2, -r * S / 2); }
          c.fillStyle = '#ffb703'; c.fillRect(-26, -40, 14, r * S + 54); c.strokeStyle = '#1f4e79'; c.lineWidth = 2; for (let y = -30; y < r * S; y += 26) { c.beginPath(); c.moveTo(-26, y); c.lineTo(-12, y + 26); c.moveTo(-12, y); c.lineTo(-26, y + 26); c.stroke(); } c.fillStyle = '#ffb703'; c.fillRect(-26, -44, n * S + 40, 10);
          c.fillStyle = 'rgba(10,30,54,.72)'; c.fillRect(0, 0, n * S, r * S); c.strokeStyle = '#eef6ff'; c.lineWidth = 3; c.strokeRect(-1.5, -1.5, n * S + 3, r * S + 3);
          const br = (x, y, col, a = 1) => { c.globalAlpha = a; c.fillStyle = U.shade(col, -0.45); c.fillRect(x * S, y * S, S, S); c.fillStyle = col; c.fillRect(x * S + 1.5, y * S + 1.5, S - 3, S / 2 - 2.5); c.fillRect(x * S + 1.5, y * S + S / 2 + 1, S / 2 - 3, S / 2 - 2.5); c.fillRect(x * S + S / 2 + 1, y * S + S / 2 + 1, S / 2 - 2.5, S / 2 - 2.5); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x * S + 1.5, y * S + 1.5, S - 3, 3); c.globalAlpha = 1; };
          g.g.forEach((l, y) => { for (let x = 0; x < n; x++) { const q = l[x]; if (q !== '0') br(x, y, q === 'x' ? '#8a8f98' : C.P[parseInt(q, 36) - 1].color); } });
          c.strokeStyle = '#ff4d4d'; c.lineWidth = 3; c.setLineDash([12, 8]); c.beginPath(); c.moveTo(0, g.l * S); c.lineTo(n * S, g.l * S); c.stroke(); c.setLineDash([]);
          if (g.bx) { const x = g.bx.x * S, y = g.bx.y * S + Math.sin(t * 4) * 3; c.fillStyle = '#ffb703'; c.fillRect(x + 3, y + 3, S - 6, S - 6); c.fillStyle = '#1f4e79'; c.font = '700 20px monospace'; c.textAlign = 'center'; c.fillText('?', x + S / 2, y + 22); }
          if (g.p) { const p = g.p, col = C.P[C.snap.tu].color, ok = (y) => p.c.every(([a, b]) => { const Y = y + b; return Y < r && (Y < 0 || g.g[Y][p.x + a] === '0'); }); let gy = p.y; while (ok(gy + 1)) gy++; for (const [a, b] of p.c) br(p.x + a, gy + b, col, 0.22); for (const [a, b] of p.c) br(p.x + a, p.y + b, g.b ? '#30343b' : col); const mx = (p.x + (Math.max(...p.c.map((q) => q[0])) + 1) / 2) * S; if (g.ph === 'choix' && C.cfg.choix) { c.strokeStyle = '#eef6ff'; c.lineWidth = 2; c.beginPath(); c.moveTo(mx, -36); c.lineTo(mx, 0); c.stroke(); } }
          const k = C.me >= 0 ? g.inv[C.me].join() + C.snap.tu : ''; if (k !== sig) { sig = k; bar.innerHTML = C.me >= 0 ? g.inv[C.me].map((b, i) => `<button type="button" data-k="${i}" data-n="${COURT[b] || b}" title="${BON[b][1]}"><kbd>${i + 1}</kbd>${BON[b][0]}<small>${BON[b][1]}</small></button>`).join('') : ''; bar.querySelectorAll('button').forEach((b) => (b.onclick = () => { C.send({ t: 'b', k: +b.dataset.k }); b.blur(); })); }
        },
      };
    },
  });
})();
