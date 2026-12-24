/* Cave à Pétards : poser, fuir, piéger. Habillage : cave à vin, tonneaux et pierres, étiquettes anciennes. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, K = GM.K, S = 56, D4 = [[0, -1, K.U], [0, 1, K.D], [-1, 0, K.L], [1, 0, K.R]];
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.pe = c.map === 'perso' && c.perso ? c.perso : null; const b = P.length > 4; [this.W, this.H] = this.pe ? GM.Perso.SCH.petards.dim(this.pe.opt) : b ? [19, 13] : [15, 11]; this.r = 0; this.start(); }
    start() {
      const { W, H } = this, pe = this.pe, mx = 9, my = (H - 1) / 2, sp = pe ? U.shuffle(GM.Perso.departs(pe)) : [[1, 1], [W - 2, H - 2], [W - 2, 1], [1, H - 2], [mx, 1], [mx, H - 2], [1, my], [W - 2, my]]; this.r++; this.g = []; this.bo = []; this.fl = []; this.pu = []; this.rt = 0; this.w8 = 0; this.fall = null; this.id = this.id || 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) this.g.push(pe && pe.pages[0].g[x + y * W] !== '?' ? { '#': 1, T: 2, '.': 0 }[pe.pages[0].g[x + y * W]] : pe ? (Math.random() * 100 < this.cfg.crates ? 2 : 0) : !x || !y || x === W - 1 || y === H - 1 || (x % 2 === 0 && y % 2 === 0) ? 1 : Math.random() * 100 < this.cfg.crates ? 2 : 0);
      this.s = this.P.map((p, i) => { const [x, y] = sp[i % sp.length]; for (let j = 0; j < H; j++) for (let k = 0; k < W; k++) if (Math.abs(j - y) + Math.abs(k - x) <= 2 && this.g[j * W + k] === 2) this.g[j * W + k] = 0; return { i, x, y, tx: x, ty: y, fx: x, fy: y, r: this.cfg.range, n: this.cfg.bombs, v: 3.6, k: 0, d: !!p.out, ld: 1 }; });
    }
    cell(x, y) { return this.g[y * this.W + x]; }
    free(x, y) { return this.cell(x, y) === 0 && !this.bo.some((b) => b.x === x && b.y === y); }
    blast(b) { const l = [[b.x, b.y]]; for (const [dx, dy] of D4) for (let k = 1; k <= b.r; k++) { const x = b.x + dx * k, y = b.y + dy * k, c = this.cell(x, y); if (c === 1) break; l.push([x, y]); if (c === 2) break; } return l; }
    put(s) { if (s.d || this.w8 || this.bo.filter((b) => b.o === s.i).length >= s.n) return; const x = Math.round(s.x), y = Math.round(s.y); if (this.bo.some((b) => b.x === x && b.y === y)) return; this.bo.push({ i: ++this.id, x, y, r: s.r, o: s.i, t: 2.2 }); this.ev('tick'); }
    boom(b) { if (b.z) return; b.z = 1; this.ev('boom', b.x * S, b.y * S); for (const [x, y] of this.blast(b)) { const q = y * this.W + x; this.fl.push({ x, y, t: 0.42, o: b.o }); if (this.g[q] === 2) { this.g[q] = 0; if (Math.random() * 100 < this.cfg.bonusRate) this.nw = (this.nw || []).concat({ x, y, k: U.int(0, 2) }); } else this.pu = this.pu.filter((p) => p.x !== x || p.y !== y); for (const o of this.bo) if (o.x === x && o.y === y && !o.z) this.boom(o); } }
    input(i, a) { if (a.t === 'b') this.put(this.s[i]); }
    move(s, dt, k) {
      let d = s.v * this.cfg.speed * dt;
      for (let n = 0; n < 4 && d > 1e-9; n++) {
        const dx = s.tx - s.x, dy = s.ty - s.y, r = Math.abs(dx) + Math.abs(dy);
        if (r < 1e-9) { let l = D4.filter((q) => k & q[2]); if (l.length > 1) l.sort((a) => ((a[0] !== 0) === !!s.ld ? 1 : -1)); const q = l.find((z) => this.free(s.tx + z[0], s.ty + z[1])); if (!q) return; s.fx = s.tx; s.fy = s.ty; s.tx += q[0]; s.ty += q[1]; s.ld = q[0] !== 0 ? 1 : 0; s.f = D4.indexOf(q); continue; }
        const back = (dx > 0 && k & K.L && !(k & K.R)) || (dx < 0 && k & K.R && !(k & K.L)) || (dy > 0 && k & K.U && !(k & K.D)) || (dy < 0 && k & K.D && !(k & K.U)); if (back && this.free(s.fx, s.fy)) { [s.tx, s.ty, s.fx, s.fy] = [s.fx, s.fy, s.tx, s.ty]; s.f ^= 1; continue; }
        const m = Math.min(d, r); s.x += Math.sign(dx) * m; s.y += Math.sign(dy) * m; d -= m; if (m === r) { s.x = s.tx; s.y = s.ty; }
      }
    }
    /** Cases menacées par les pétards posés (et un de plus, si donné). */
    danger(ex) { const D = new Set(this.fl.map((f) => f.y * this.W + f.x)); for (const b of ex ? [...this.bo, ex] : this.bo) for (const [x, y] of this.blast(b)) D.add(y * this.W + x); if (this.fall) for (const q of this.fall.slice(0, 5)) D.add(q); return D; }
    /** Plus court chemin jusqu'à une case qui convient : [première direction, distance]. */
    path(s, ok, D, ex) { const st = s.ty * this.W + s.tx, seen = new Set([st]); let q = [[s.tx, s.ty, 0, 0]]; const hot = new Set(this.fl.map((f) => f.y * this.W + f.x)); while (q.length) { const [x, y, f, n] = q.shift(); if (ok(x, y, n)) return [f, n]; if (n > 16) continue; for (const [dx, dy, b] of U.shuffle(D4.slice())) { const X = x + dx, Y = y + dy, c = Y * this.W + X; if (seen.has(c) || !this.free(X, Y) || hot.has(c) || (ex && ex.x === X && ex.y === Y) || (D && D.has(c))) continue; seen.add(c); q.push([X, Y, f || b, n + 1]); } } return null; }
    think(s) {
      const lv = this.cfg.bot, W = this.W, D = this.danger(), here = s.ty * W + s.tx; if (D.has(here)) { const p = this.path(s, (x, y) => !D.has(y * W + x)); return p ? p[0] : 0; }
      const foe = (x, y) => this.s.some((o) => !o.d && !this.ally(o.i, s.i) && Math.round(o.x) === x && Math.round(o.y) === y);
      if (this.bo.filter((b) => b.o === s.i).length < s.n && Math.random() < [0.35, 0.7, 1][lv]) { const b = { x: s.tx, y: s.ty, r: s.r }, B = this.blast(b); if (B.some(([x, y]) => this.cell(x, y) === 2 || foe(x, y))) { const E = this.danger(b), p = this.path(s, (x, y, n) => n > 0 && !E.has(y * W + x), null, b); if (p && (p[1] <= 6 || lv === 0)) { this.put(s); return p[0]; } } }
      if (lv && this.pu.length) { const p = this.path(s, (x, y) => this.pu.some((q) => q.x === x && q.y === y), D); if (p) return p[0]; }
      const p = this.path(s, (x, y, n) => n > 0 && (D4.some(([a, b]) => this.cell(x + a, y + b) === 2) || foe(x, y)), D) || this.path(s, (x, y, n) => n >= 3, D); return p ? p[0] : 0;
    }
    step(dt) {
      if (this.w8 > 0) { this.w8 -= dt; this.fl = this.fl.filter((f) => (f.t -= dt) > 0); if (this.w8 <= 0) { if (Math.max(...(this.teams ? this.teams.map((_, t) => this.teamSum(t)) : this.sc)) >= this.cfg.wins || this.r >= 25) this.finish(); else this.start(); } return; }
      this.rt += dt; const left = this.cfg.duration - this.rt; this.info = left > 0 ? `Manche ${this.r} · ${Math.ceil(left)} s` : 'La cave s’effondre !';
      if (left <= 0) { if (!this.fall) { this.fall = []; for (let l = 1; l < this.H / 2; l++) { for (let x = l; x < this.W - l; x++) this.fall.push(l * this.W + x); for (let y = l + 1; y < this.H - l; y++) this.fall.push(y * this.W + this.W - 1 - l); for (let x = this.W - 2 - l; x >= l; x--) this.fall.push((this.H - 1 - l) * this.W + x); for (let y = this.H - 2 - l; y > l; y--) this.fall.push(y * this.W + l); } this.ft = 0; this.say('La cave s’effondre !'); } this.ft -= dt; while (this.ft <= 0 && this.fall.length) { const q = this.fall.shift(); if (this.g[q] === 1) continue; this.ft += 0.22; this.g[q] = 1; const x = q % this.W, y = Math.floor(q / this.W); this.bo = this.bo.filter((b) => b.x !== x || b.y !== y); this.pu = this.pu.filter((b) => b.x !== x || b.y !== y); this.ev('tock'); for (const s of this.s) if (!s.d && ((Math.round(s.x) === x && Math.round(s.y) === y) || (s.tx === x && s.ty === y))) this.kill(s); } }
      for (const b of this.bo) { b.t -= dt; if (b.t <= 0) this.boom(b); } this.bo = this.bo.filter((b) => !b.z); this.fl = this.fl.filter((f) => (f.t -= dt) > 0); if (this.nw) { this.pu.push(...this.nw); this.nw = null; }
      for (const s of this.s) {
        if (s.d) continue; if (this.P[s.i].out) { s.d = true; continue; } let k = this.P[s.i].k;
        if (this.bot(s.i)) { if (Math.abs(s.x - s.tx) + Math.abs(s.y - s.ty) < 1e-6) s.k = this.think(s); k = s.k; } this.move(s, dt, k); const x = Math.round(s.x), y = Math.round(s.y);
        const q = this.pu.findIndex((p) => p.x === x && p.y === y); if (q >= 0) { const p = this.pu.splice(q, 1)[0]; if (p.k === 0) s.r = Math.min(9, s.r + 1); else if (p.k === 1) s.n = Math.min(8, s.n + 1); else s.v = Math.min(6.2, s.v + 0.45); this.ev('pick'); }
        const f = this.fl.find((q) => q.x === x && q.y === y && q.t < 0.38); if (f) this.kill(s, f.o);
      }
      const al = this.s.filter((s) => !s.d), T = new Set(al.map((s) => (this.teams ? this.P[s.i].team : s.i))); if (T.size <= 1) { if (al.length) { this.sc[al[0].i]++; this.say(`${this.teams ? this.teams[this.P[al[0].i].team].n : this.P[al[0].i].name} remporte la manche`); } else this.say('Personne n’en réchappe : manche nulle'); this.w8 = 2.6; }
    }
    kill(s, by) { s.d = true; this.ev('bad', s.x * S, s.y * S); this.say(by === undefined ? `${this.P[s.i].name} est enseveli` : by === s.i ? `${this.P[s.i].name} saute sur son propre pétard` : `${this.P[by].name} souffle ${this.P[s.i].name}`); }
    view() { return { w: this.W, h: this.H, g: this.g.join(''), p: this.s.map((s) => ({ i: s.i, x: U.r2(s.x), y: U.r2(s.y), d: s.d ? 1 : 0, f: s.f || 0 })), b: this.bo.map((b) => [b.x, b.y, U.r1(b.t)]), f: this.fl.map((f) => [f.x, f.y, U.r2(f.t)]), u: this.pu.map((p) => [p.x, p.y, p.k]), s: this.s.map((s) => [s.r, s.n]) }; }
  }
  GM.engine('petards', {
    create: (c, P) => new G(c, P), lerp: ['p'], board: ['map'], jump: 1.5, hud: 'right', pads: 'UDLRF', tlabel: { F: 'Pétard' }, pad4: true,
    keys: '{MOVE} : se déplacer. {F} : poser un pétard. Ramasse mèches, pétards et bottes dans les tonneaux',
    theme: { bg: '#2a2026', fg: '#f4e4c1', ac: '#ff9f1c', panel: 'rgba(24,15,20,.88)', font: "'Almendra SC',serif", gfont: 'Almendra+SC:wght@400', rad: '3px' },
    client(C) {
      let t = 0;
      return {
        key(k, e) { if (k === 'F' && !e.repeat) C.send({ t: 'b' }); },
        draw(c, w, h, g, dt) {
          t += dt; c.fillStyle = '#2a2026'; c.fillRect(0, 0, w, h); C.fit(c, g.w * S, g.h * S); const col = (i) => (C.cfg.teams ? C.cfg.teams[C.P[i].team].c : C.P[i].color);
          for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const q = g.g[y * g.w + x], X = x * S, Y = y * S; c.fillStyle = (x + y) % 2 ? '#7a6250' : '#725b4a'; c.fillRect(X, Y, S + 0.5, S + 0.5); if (q === '1') { c.fillStyle = '#4a4450'; c.fillRect(X, Y, S + 0.5, S + 0.5); c.fillStyle = '#69616f'; U.rr(c, X + 3, Y + 3, S * 0.55, S * 0.38, 5); c.fill(); U.rr(c, X + S * 0.65, Y + 3, S * 0.3, S * 0.38, 5); c.fill(); U.rr(c, X + 3, Y + S * 0.5, S * 0.3, S * 0.42, 5); c.fill(); U.rr(c, X + S * 0.4, Y + S * 0.5, S * 0.55, S * 0.42, 5); c.fill(); } else if (q === '2') { c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(X + S / 2 + 3, Y + S - 8, 21, 8, 0, 0, 7); c.fill(); c.fillStyle = '#a5632d'; U.rr(c, X + 8, Y + 5, S - 16, S - 11, 13); c.fill(); c.strokeStyle = '#6b3a16'; c.lineWidth = 2; for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(X + 8 + k * 10, Y + 7); c.lineTo(X + 8 + k * 10, Y + S - 8); c.stroke(); } c.fillStyle = '#3f3a45'; c.fillRect(X + 7, Y + 14, S - 14, 5); c.fillRect(X + 7, Y + S - 22, S - 14, 5); } }
          for (const [x, y, k] of g.u) { c.save(); c.translate((x + 0.5) * S, (y + 0.5) * S + Math.sin(t * 4 + x) * 3); c.fillStyle = '#f4e4c1'; U.rr(c, -19, -19, 38, 38, 4); c.fill(); c.strokeStyle = '#7b2d26'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#7b2d26'; if (k === 0) { c.fillRect(-3, -13, 6, 26); c.fillRect(-13, -3, 26, 6); } else if (k === 1) { U.circ(c, 0, 3, 10); c.fill(); c.fillRect(-2, -13, 4, 8); } else { c.beginPath(); c.moveTo(-8, -12); c.lineTo(2, -12); c.lineTo(2, 2); c.lineTo(13, 6); c.lineTo(13, 12); c.lineTo(-8, 12); c.fill(); } c.restore(); }
          for (const [x, y, q] of g.b) { const k = 1 + Math.sin(t * (q < 0.8 ? 26 : 11)) * 0.08; c.save(); c.translate((x + 0.5) * S, (y + 0.5) * S); c.scale(k, k); c.fillStyle = '#c1272d'; U.rr(c, -10, -15, 20, 34, 5); c.fill(); c.fillStyle = '#f4e4c1'; c.fillRect(-10, -5, 20, 9); c.strokeStyle = '#eee'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -15); c.quadraticCurveTo(4, -24, 11, -22); c.stroke(); c.fillStyle = '#ffd23f'; U.circ(c, 11, -22, 4 + Math.random() * 4); c.fill(); c.restore(); }
          for (const [x, y, q] of g.f) { const a = Math.min(1, q * 5); c.globalAlpha = a; c.fillStyle = '#ff7b1c'; U.rr(c, x * S + 1, y * S + 1, S - 2, S - 2, 14); c.fill(); c.fillStyle = '#ffe28a'; U.circ(c, (x + 0.5) * S, (y + 0.5) * S, S * 0.3); c.fill(); c.globalAlpha = 1; }
          for (const p of g.p) { if (p.d) continue; const X = (p.x + 0.5) * S, Y = (p.y + 0.5) * S, k = Math.sin((p.x + p.y) * 9) * 3, e = [[0, -3], [0, 3], [-5, 0], [5, 0]][p.f]; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(X, Y + 19, 16, 6, 0, 0, 7); c.fill(); c.fillStyle = '#2a2026'; U.circ(c, X - 7, Y + 17 + k, 5); c.fill(); U.circ(c, X + 7, Y + 17 - k, 5); c.fill(); c.fillStyle = col(p.i); U.rr(c, X - 16, Y - 14, 32, 32, 12); c.fill(); c.fillStyle = U.shade(C.P[p.i].color, -0.4); c.beginPath(); c.ellipse(X, Y - 15, 20, 6, 0, 0, 7); c.fill(); U.rr(c, X - 11, Y - 28, 22, 14, 4); c.fill(); if (p.f) { c.fillStyle = '#fff'; U.circ(c, X - 6 + e[0], Y - 2, 5); c.fill(); U.circ(c, X + 6 + e[0], Y - 2, 5); c.fill(); c.fillStyle = '#1b1014'; U.circ(c, X - 6 + e[0] * 1.4, Y - 1, 2.4); c.fill(); U.circ(c, X + 6 + e[0] * 1.4, Y - 1, 2.4); c.fill(); } c.font = '15px "Almendra SC",serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#1b1014'; c.strokeText(C.name(p.i), X, Y - 34); c.fillStyle = '#fff'; c.fillText(C.name(p.i), X, Y - 34); }
          if (C.me >= 0) { const s = g.s[C.me]; c.fillStyle = '#f4e4c1'; c.textAlign = 'left'; c.font = '20px "Almendra SC",serif'; c.fillText(`Portée ${s[0]} · Pétards ${s[1]}`, 10, g.h * S + 24); }
        },
      };
    },
  });
})();
