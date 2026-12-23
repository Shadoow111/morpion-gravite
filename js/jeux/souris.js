/* Mac-Pan : une souris ramasse les miettes, les autres joueurs sont les chats.
   Labyrinthes fabriqués à chaque partie. Habillage : cuisine la nuit, carrelage et confiture. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, DX = [0, 0, -1, 1], DY = [-1, 1, 0, 0];
  /** Labyrinthe symétrique, sans cul-de-sac, avec un panier au centre. 1 = mur. */
  function maze(W, H) {
    const g = Array.from({ length: H }, () => Array(W).fill(1)), half = (W - 1) / 2, st = [[1, 1]]; g[1][1] = 0;
    while (st.length) { const [x, y] = st[st.length - 1], o = [0, 1, 2, 3].filter((d) => { const X = x + DX[d] * 2, Y = y + DY[d] * 2; return X > 0 && X <= half && Y > 0 && Y < H - 1 && g[Y][X]; }); if (!o.length) { st.pop(); continue; } const d = U.pick(o); g[y + DY[d]][x + DX[d]] = 0; g[y + DY[d] * 2][x + DX[d] * 2] = 0; st.push([x + DX[d] * 2, y + DY[d] * 2]); }
    for (let y = 1; y < H - 1; y++) for (let x = 0; x < half; x++) g[y][W - 1 - x] = g[y][x];
    for (let y = 1; y < H - 1; y += 2) if (y % 4 === 1 && !g[y][half - 1]) g[y][half] = 0;
    const cx = half, cy = (H - 1) / 2 | 0; for (let y = -1; y <= 1; y++) for (let x = -2; x <= 2; x++) g[cy + y][cx + x] = 0;
    for (let n = 0; n < 4; n++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { if (g[y][x]) continue; const w = [0, 1, 2, 3].filter((d) => g[y + DY[d]][x + DX[d]]); if (w.length < 3) continue; const o = w.filter((d) => { const X = x + DX[d], Y = y + DY[d]; return X > 0 && X < W - 1 && Y > 0 && Y < H - 1 && !(g[Y + DY[d]] || [])[X + DX[d]] && Y + DY[d] > 0 && Y + DY[d] < H - 1; }); if (o.length) { const d = U.pick(o); g[y + DY[d]][x + DX[d]] = 0; g[y + DY[d]][W - 1 - x - DX[d]] = 0; } }
    return g;
  }
  class G extends GM.Base {
    constructor(c, P) {
      super(c, P); const [W, H] = { petite: [15, 13], moyenne: [21, 15], grande: [29, 19] }[c.mapSize]; this.W = W; this.H = H; this.g = maze(W, H); this.life = c.lives; this.pw = 0; this.cx = (W - 1) / 2; this.cy = (H - 1) / 2 | 0;
      const q = [[this.cx, this.cy]], seen = new Set([this.cx + this.cy * W]); while (q.length) { const [x, y] = q.shift(); for (let d = 0; d < 4; d++) { const X = x + DX[d], Y = y + DY[d], k = X + Y * W; if (!this.g[Y][X] && !seen.has(k)) { seen.add(k); q.push([X, Y]); } } }
      this.dot = new Set(); for (const k of seen) { const x = k % W, y = k / W | 0; if (Math.abs(x - this.cx) > 2 || Math.abs(y - this.cy) > 1) this.dot.add(k); } this.pep = new Set(); for (const [x, y] of [[1, 1], [W - 2, 1], [1, H - 2], [W - 2, H - 2]]) { let b = null, bd = 99; for (const k of this.dot) { const d = Math.abs(k % W - x) + Math.abs((k / W | 0) - y); if (d < bd) { bd = d; b = k; } } if (b !== null) { this.dot.delete(b); this.pep.add(b); } }
      this.tot = this.dot.size; let far = 0; this.home = [this.cx, this.cy]; for (const k of this.dot) { const x = k % W, y = k / W | 0; if (x === this.cx || Math.abs(x - this.cx) < 2) if (y - this.cy > far) { far = y - this.cy; this.home = [x, y]; } }
      this.a = P.map((p, i) => ({ i, m: p.team === 0, d: 3, w: -1, dead: 0 })); this.spawn();
    }
    spawn() { let n = 0; for (const a of this.a) { [a.cx, a.cy] = a.m ? this.home : [this.cx - 2 + (n++ % 5), this.cy]; a.x = a.cx; a.y = a.cy; a.tx = a.cx; a.ty = a.cy; a.dead = 0; } this.hold = 1.4; this.pw = 0; }
    dist(tx, ty) { const D = new Int16Array(this.W * this.H).fill(9999), q = [tx + ty * this.W]; D[q[0]] = 0; for (let n = 0; n < q.length; n++) { const k = q[n]; for (const s of [-this.W, this.W, -1, 1]) if (!this.g[(k + s) / this.W | 0][(k + s) % this.W] && D[k + s] === 9999) { D[k + s] = D[k] + 1; q.push(k + s); } } return D; }
    step(dt) {
      const left = this.cfg.duration - this.t; this.info = `${Math.max(0, Math.ceil(left))} s · ${this.dot.size} miettes · ${'♥'.repeat(this.life)}`; if (this.hold > 0) { this.hold -= dt; return; }
      const M = this.a.find((a) => a.m); if (left <= 0) return this.finish('Temps écoulé : les chats gagnent !'); this.pw = Math.max(0, this.pw - dt);
      for (const a of this.a) {
        const P = this.P[a.i]; if (P.out) continue; if (a.dead > 0) { a.dead -= dt; if (a.dead <= 0) { a.cx = a.x = a.tx = this.cx; a.cy = a.y = a.ty = this.cy; } continue; }
        let v = 6.6 * (a.m ? this.cfg.pacSpeed : this.cfg.ghostSpeed * (this.pw > 0 ? 0.62 : 1)) * dt;
        const k = P.k; if (!this.bot(a.i)) { if (k & 15) { const l = [1, 2, 4, 8]; const n = l.findIndex((b, d) => k & b && d !== a.lk); if (n >= 0 && !(a.lk >= 0 && k & l[a.lk] && this.pressed(a, n))) a.w = n; if (!(k & l[a.lk])) a.lk = n; } }
        while (v > 0) {
          const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.abs(dx) + Math.abs(dy); if (d > v) { a.x += Math.sign(dx) * v; a.y += Math.sign(dy) * v; if (a.w >= 0 && a.w === (a.d ^ 1)) { const ox = a.tx, oy = a.ty; a.tx = a.cx; a.ty = a.cy; a.cx = ox; a.cy = oy; a.d = a.w; } v = 0; } else {
            a.x = a.tx; a.y = a.ty; a.cx = a.tx; a.cy = a.ty; v -= d; if (a.m) this.eat(a); if (this.over) return; if (this.bot(a.i)) this.think(a, M);
            const ok = (q) => q >= 0 && !this.g[a.cy + DY[q]][a.cx + DX[q]]; if (ok(a.w)) a.d = a.w; else if (!ok(a.d)) break; a.tx = a.cx + DX[a.d]; a.ty = a.cy + DY[a.d];
          }
        }
        if (!a.m && Math.hypot(a.x - M.x, a.y - M.y) < 0.65) { if (this.pw > 0) { a.dead = 5; this.sc[M.i] += 50; this.ev('pick', a.x, a.y); this.say(`${this.P[M.i].name} croque ${this.P[a.i].name} !`); } else { this.life--; this.sc[a.i] += 100; this.ev('bad', M.x, M.y); this.say(`${this.P[a.i].name} attrape la souris !`); if (this.life <= 0) return this.finish('Les chats gagnent !'); this.spawn(); return; } }
      }
    }
    pressed() { return false; }
    eat(a) { const k = a.cx + a.cy * this.W; if (this.dot.delete(k)) { this.sc[a.i] += 1; if (this.dot.size % 2) this.ev('tick'); if (!this.dot.size) this.finish('La souris a tout mangé !'); } if (this.pep.delete(k)) { this.pw = this.cfg.powerDur; this.ev('win', a.x, a.y); this.say('Piment ! La souris devient géante'); } }
    think(a, M) {
      const lv = this.cfg.bot, o = [0, 1, 2, 3].filter((d) => !this.g[a.cy + DY[d]][a.cx + DX[d]]); if (Math.random() < [0.4, 0.15, 0.03][lv]) { a.w = U.pick(o); return; } const W = this.W, at = (d) => a.cx + DX[d] + (a.cy + DY[d]) * W;
      if (!a.m) { const mates = this.a.filter((q) => !q.m), n = mates.indexOf(a); let tx = M.cx, ty = M.cy; if (n % 3 === 1) for (let s = 0; s < 4; s++) if (!this.g[ty + DY[M.d]][tx + DX[M.d]]) { tx += DX[M.d]; ty += DY[M.d]; } const D = this.dist(tx, ty), s = this.pw > 0 ? -1 : 1; o.sort((p, q) => s * (D[at(p)] - D[at(q)]) + (n > 1 ? (p === (a.d ^ 1) ? 2 : 0) - (q === (a.d ^ 1) ? 2 : 0) : 0)); a.w = o[0]; return; }
      const cats = this.a.filter((q) => !q.m && q.dead <= 0 && !this.P[q.i].out).map((q) => this.dist(q.cx, q.cy)), me = this.dist(a.cx, a.cy); let b = null, bs = 1e9; for (const S of [this.dot, this.pep]) for (const k of S) { const dg = Math.min(99, ...cats.map((D) => D[k])), s = me[k] + (this.pw > 0 ? 0 : dg < me[k] ? 25 : 0) - (S === this.pep ? 4 : 0); if (s < bs) { bs = s; b = k; } }
      const T = b === null ? me : this.dist(b % W, b / W | 0); o.sort((p, q) => { const f = (d) => { const c = Math.min(99, ...cats.map((D) => D[at(d)])); return T[at(d)] + (this.pw > 0.8 ? 0 : c < 5 ? (5 - c) * 14 : 0); }; return f(p) - f(q); }); a.w = o[0];
    }
    drop(i) { if (this.a[i].m) this.finish('La souris a filé : les chats gagnent !'); }
    view() { return { W: this.W, H: this.H, g: this.g.map((r) => r.join('')).join(''), d: [...this.dot], pp: [...this.pep], p: this.a.map((a) => ({ i: a.i, x: U.r2(a.x), y: U.r2(a.y), d: a.d, m: a.m ? 1 : 0, z: a.dead > 0 ? 1 : 0 })), w: U.r1(this.pw) }; }
  }
  GM.engine('souris', {
    create: (c, P) => new G(c, P), lerp: ['p'], jump: 2.5, hud: 'left', pads: 'UDLR', pad4: true, board: ['mapSize'],
    keys: '{MOVE} : se diriger',
    theme: { bg: '#14213d', fg: '#fdf6e3', ac: '#f4a259', panel: 'rgba(20,33,61,.9)', font: "'Chewy',cursive", gfont: 'Chewy', rad: '18px' },
    client(C) {
      let t = 0; const S = 32;
      return {
        draw(c, w, h, g, dt) {
          t += dt; const { W, H } = g; c.fillStyle = '#14213d'; c.fillRect(0, 0, w, h); C.fit(c, W * S, H * S);
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { c.fillStyle = (x + y) % 2 ? '#e8dcc0' : '#d8c7a2'; c.fillRect(x * S, y * S, S, S); }
          const wl = (x, y) => x >= 0 && y >= 0 && x < W && y < H && g.g[x + y * W] === '1'; for (const [o, col, k] of [[6, 'rgba(70,45,20,.35)', 13], [0, '#8c3b3b', 13], [-3, '#b85450', 9]]) { c.fillStyle = col; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (wl(x, y)) { const X = x * S + S / 2, Y = y * S + S / 2 + o; U.circ(c, X, Y, k); c.fill(); if (wl(x + 1, y)) c.fillRect(X, Y - k, S, k * 2); if (wl(x, y + 1)) c.fillRect(X - k, Y, k * 2, S); } }
          c.fillStyle = '#c69c6d'; U.rr(c, (W / 2 - 2.6) * S, (H / 2 - 1.1) * S, 5.2 * S, 2.2 * S, 24); c.globalAlpha = 0.6; c.fill(); c.globalAlpha = 1;
          c.fillStyle = '#e0962e'; for (const k of g.d) { const x = k % W * S + S / 2, y = (k / W | 0) * S + S / 2; c.beginPath(); c.moveTo(x - 4, y + 3); c.lineTo(x + 4, y + 3); c.lineTo(x + 2, y - 4); c.fill(); }
          for (const k of g.pp) { const x = k % W * S + S / 2, y = (k / W | 0) * S + S / 2 + Math.sin(t * 5) * 2; c.save(); c.translate(x, y); c.rotate(0.6); c.fillStyle = '#d62828'; c.beginPath(); c.moveTo(-6, -8); c.quadraticCurveTo(9, -8, 4, 13); c.quadraticCurveTo(-7, 4, -6, -8); c.fill(); c.fillStyle = '#3a7d44'; c.fillRect(-3, -13, 4, 6); c.restore(); }
          for (const a of g.p) {
            const P = C.P[a.i]; if (a.z || P.out) continue; const x = a.x * S + S / 2, y = a.y * S + S / 2, big = a.m && g.w > 0 ? 1.35 : 1, sc = !a.m && g.w > 0; c.save(); c.translate(x, y); c.scale(big, big); c.fillStyle = 'rgba(50,30,10,.3)'; c.beginPath(); c.ellipse(0, 11, 13, 5, 0, 0, 7); c.fill(); const fx = DX[a.d], fy = DY[a.d];
            c.strokeStyle = a.m ? '#e8a0a0' : U.shade(P.color, -0.3); c.lineWidth = 3.5; c.beginPath(); c.moveTo(-fx * 9, -fy * 9); c.quadraticCurveTo(-fx * 18 + Math.sin(t * 9) * 5, -fy * 18 + Math.cos(t * 9) * 5, -fx * 22, -fy * 22 - 3); c.stroke();
            const col = sc && (g.w > 1.5 || t * 6 % 2 < 1) ? '#8fa3c4' : P.color; c.fillStyle = col; if (a.m) { for (const s of [-1, 1]) { c.fillStyle = col; U.circ(c, s * 10, -10, 8); c.fill(); c.fillStyle = '#f7b5b5'; U.circ(c, s * 10, -10, 4.5); c.fill(); } } else for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 14, -18); c.lineTo(s * 13, 0); c.lineTo(s * 2, -11); c.fill(); }
            c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 14, 13, 0, 0, 7); c.fill(); c.strokeStyle = a.i === C.me ? '#fff' : 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.stroke();
            for (const s of [-1, 1]) { c.fillStyle = a.m ? '#fff' : sc ? '#fff' : '#ffe66d'; U.circ(c, s * 5 + fx * 3, -2 + fy * 3, 4); c.fill(); c.fillStyle = '#1a1a1a'; if (a.m) U.circ(c, s * 5 + fx * 4.5, -2 + fy * 4.5, 2); else { c.beginPath(); c.ellipse(s * 5 + fx * 4, -2 + fy * 4, 1.2, 3.4, 0, 0, 7); } c.fill(); } c.fillStyle = '#e07a7a'; U.circ(c, fx * 5, 5 + fy * 3, 2); c.fill(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1; for (const s of [-1, 1]) for (const q of [-1, 2]) { c.beginPath(); c.moveTo(s * 7, 5); c.lineTo(s * 17, 5 + q * 2); c.stroke(); } c.restore();
            c.fillStyle = '#14213d'; c.font = '13px Chewy,cursive'; c.textAlign = 'center'; c.strokeStyle = '#fdf6e3'; c.lineWidth = 3; c.strokeText(P.name, x, y - 23); c.fillText(P.name, x, y - 23);
          }
        },
      };
    },
  });
})();
