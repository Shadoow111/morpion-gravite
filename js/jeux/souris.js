/* Pac-Man : une souris ramasse les miettes, les autres joueurs sont les chats.
   Labyrinthes fabriqués à chaque partie. Habillage : borne d'arcade, néons violets et gros pixels (créations du site). */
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
      super(c, P); this.life = c.lives; this.pw = 0; const Z = c.mapSize === 'perso' && c.perso ? GM.Perso.souris(c.perso) : null;
      if (Z) { Object.assign(this, { W: Z.W, H: Z.H, g: Z.g, cx: Z.cx, cy: Z.cy, home: Z.home, dot: new Set(Z.miettes), pep: new Set(Z.piments) }); this.tot = this.dot.size; } else this.fabriquer(c);
      this.a = P.map((p, i) => ({ i, m: p.team === 0, d: 3, w: -1, dead: 0 })); this.spawn();
    }
    fabriquer(c) {
      const [W, H] = { petite: [15, 13], moyenne: [21, 15], grande: [29, 19] }[c.mapSize] || [21, 15]; this.W = W; this.H = H; this.g = maze(W, H); this.cx = (W - 1) / 2; this.cy = (H - 1) / 2 | 0;
      const q = [[this.cx, this.cy]], seen = new Set([this.cx + this.cy * W]); while (q.length) { const [x, y] = q.shift(); for (let d = 0; d < 4; d++) { const X = x + DX[d], Y = y + DY[d], k = X + Y * W; if (!this.g[Y][X] && !seen.has(k)) { seen.add(k); q.push([X, Y]); } } }
      this.dot = new Set(); for (const k of seen) { const x = k % W, y = k / W | 0; if (Math.abs(x - this.cx) > 2 || Math.abs(y - this.cy) > 1) this.dot.add(k); } this.pep = new Set(); for (const [x, y] of [[1, 1], [W - 2, 1], [1, H - 2], [W - 2, H - 2]]) { let b = null, bd = 99; for (const k of this.dot) { const d = Math.abs(k % W - x) + Math.abs((k / W | 0) - y); if (d < bd) { bd = d; b = k; } } if (b !== null) { this.dot.delete(b); this.pep.add(b); } }
      this.tot = this.dot.size; let far = 0; this.home = [this.cx, this.cy]; for (const k of this.dot) { const x = k % W, y = k / W | 0; if (x === this.cx || Math.abs(x - this.cx) < 2) if (y - this.cy > far) { far = y - this.cy; this.home = [x, y]; } }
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
    view() { return { W: this.W, H: this.H, cx: this.cx, cy: this.cy, g: this.g.map((r) => r.join('')).join(''), d: [...this.dot], pp: [...this.pep], p: this.a.map((a) => ({ i: a.i, x: U.r2(a.x), y: U.r2(a.y), d: a.d, m: a.m ? 1 : 0, z: a.dead > 0 ? 1 : 0 })), w: U.r1(this.pw) }; }
  }
  /* Souris : toujours ce rond jaune (demandé tel quel), pour tous, sans couleur ni chapeau de joueur. j = jaune, k = noir, w = blanc. */
  const ROND = ['........kkkkkk.......', '......kkjjjjjjkk.....', '....kkjjjjjjjjjjkk...', '...kjjjjjjjjjjjjjjk..', '..kjjjjjjjjkwjjjjjjk.', '..kjjjjjjjkkwwjjjjjk.', '.kjjjjjjjjkkkkjjjjjjk', '.kjjjjjjjjkkkkjjjjjjk', 'kjjjjjjjjjjkkjjjjjkk.', 'kjjjjjjjjjjjjjjjkk...', 'kjjjjjjjjjjjjjkk.....', 'kjjjjjjjjjjjkk.......', 'kjjjjjjjjjkk.........', 'kjjjjjjjjjjkk........', '.kjjjjjjjjjjjkk......', '.kjjjjjjjjjjjjjkk....', '..kjjjjjjjjjjjjjjkk..', '..kjjjjjjjjjjjjjjjjk.', '...kjjjjjjjjjjjjjjk..', '....kkjjjjjjjjjjkk...', '......kkjjjjjjkk.....', '........kkkkkk.......'];
  /** Bouche : 0 ouverte (le dessin ci-dessus), 1 à moitié, 2 fermée. Les deux autres viennent du cercle complet, moitié gauche en miroir. */
  const bouches = [], rond = (b) => bouches[b] || (bouches[b] = (() => {
    const v = document.createElement('canvas'), q = v.getContext('2d'); v.width = v.height = 22 * 4;
    ROND.forEach((l, y) => {
      const bord = l.search(/[^.]/), plein = l.search(/j/);
      for (let x = 0; x < 22; x++) {
        let p = l[x] || '.'; const e = b === 1 ? Math.round((x - 10) * 0.2) : 0;
        if (b) { if (x > 10 && !(y > 3 && y < 9 && x < 14)) p = x > 21 - bord ? '.' : plein < 0 || x > 21 - plein ? 'k' : 'j'; if (x > 9 && x <= 21 - bord) { const h = Math.abs(y - 12); if (h < e) p = '.'; else if (h === e) p = 'k'; } }
        if (p !== '.') { q.fillStyle = p === 'j' ? '#ffed5d' : p === 'k' ? '#000' : '#fff'; q.fillRect(x * 4, y * 4, 4, 4); }
      }
    }); return v;
  })());
  /** Skin imposé à une équipe : le salon le montre à la place du chapeau, sans bouton pour en changer (js/main.js). */
  (GM.Impose = GM.Impose || {}).souris = { team: 0, nom: 'La souris', mot: 'Skin imposé : il ne peut pas être modifié.', img: () => rond(0).toDataURL() };
  GM.engine('souris', {
    create: (c, P) => new G(c, P), lerp: ['p'], jump: 2.5, hud: 'left', pads: 'UDLR', pad4: true, board: ['mapSize'],
    keys: '{MOVE} : se diriger',
    theme: { bg: '#05030a', fg: '#ffffff', ac: '#ffd23f', panel: 'rgba(26,11,46,.92)', font: "'Press Start 2P',monospace", gfont: 'Press+Start+2P', rad: '0px' },
    client(C) {
      let t = 0; const S = 32, F = "'Press Start 2P',monospace";
      let bouge = 0, vu = null; // la souris mâche tant qu'elle avance, et garde la bouche ouverte à l'arrêt
      const souris = (c, d) => { c.save(); if (d === 2) c.scale(-1, 1); else if (d < 2) c.rotate(d ? Math.PI / 2 : -Math.PI / 2); c.drawImage(rond(bouge > 0 ? [0, 1, 2, 1][Math.floor(t * 14) % 4] : 0), -14.7, -14.7, 29.4, 29.4); c.restore(); };
      /* Chats : fantômes (14 × 14, demandés tels quels) à la couleur du joueur, les yeux vers la direction de marche. Une image par couleur et direction. */
      const CORPS = ['.....XXXX.....', '...XXXXXXXX...', '..XXXXXXXXXX..', '.XXXXXXXXXXXX.', '.XXXXXXXXXXXX.', '.XXXXXXXXXXXX.', 'XXXXXXXXXXXXXX', 'XXXXXXXXXXXXXX', 'XXXXXXXXXXXXXX', 'XXXXXXXXXXXXXX', 'XXXXXXXXXXXXXX', 'XXXXXXXXXXXXXX', 'XX.XXX..XXX.XX', 'X...XX..XX...X'], faits = {};
      const fantome = (col, d) => faits[col + d] || (faits[col + d] = (() => {
        const v = document.createElement('canvas'), q = v.getContext('2d'); v.width = v.height = 14 * 6; const R = (f, x, y, l, h) => { q.fillStyle = f; q.fillRect(x * 6, y * 6, l * 6, h * 6); };
        CORPS.forEach((l, y) => [...l].forEach((p, x) => { if (p === 'X') R(col, x, y, 1, 1); })); const ox = [2, 2, 1, 3][d], oy = [2, 4, 3, 3][d], [px, py] = [[1, 0], [1, 3], [0, 2], [2, 2]][d];
        for (const x of [ox, ox + 6]) { R('#f1f1f1', x + 1, oy, 2, 5); R('#f1f1f1', x, oy + 1, 4, 3); R('#0a1ee6', x + px, oy + py, 2, 2); } return v;
      })());
      /** Apeuré : il tremble et vire au bleu foncé, puis clignote quand le piment s'épuise. */
      const chat = (c, d, col, peur, bleu) => { const x = peur ? Math.sin(t * 45) * 1.2 : 0; c.drawImage(fantome(bleu ? '#2f3fa8' : col, d), -14 + x, -14, 28, 28); };
      return {
        draw(c, w, h, g, dt) {
          t += dt; const { W, H } = g; c.fillStyle = '#05030a'; c.fillRect(0, 0, w, h); C.fit(c, W * S, H * S);
          const wl = (x, y) => x >= 0 && y >= 0 && x < W && y < H && g.g[x + y * W] === '1';
          // murs : blocs sombres, contour néon seulement du côté des couloirs
          c.fillStyle = '#1a0b2e'; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (wl(x, y)) c.fillRect(x * S, y * S, S, S);
          c.beginPath();
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!wl(x, y)) continue; for (let d = 0; d < 4; d++) { const X = x + DX[d], Y = y + DY[d]; if (X < 0 || Y < 0 || X >= W || Y >= H || wl(X, Y)) continue; const px = x * S + (d === 3 ? S - 3 : 3), py = y * S + (d === 1 ? S - 3 : 3); c.moveTo(px, py); if (d < 2) c.lineTo(px + S - 6, py); else c.lineTo(px, py + S - 6); } }
          c.lineCap = 'square'; c.strokeStyle = 'rgba(214,60,255,.28)'; c.lineWidth = 8; c.stroke(); c.strokeStyle = '#d63cff'; c.lineWidth = 2.5; c.stroke();
          c.strokeStyle = '#3dffb0'; c.lineWidth = 2; c.strokeRect((g.cx - 2) * S, (g.cy + 0.5 - 1.1) * S, 5 * S, 2.2 * S);
          // miettes (petits éclats) et piments qui pulsent
          c.fillStyle = '#ffd23f'; for (const k of g.d) { const x = k % W * S + S / 2, y = (k / W | 0) * S + S / 2; c.fillRect(x - 3, y - 2, 5, 5); c.fillRect(x + 2, y - 4, 2, 2); }
          for (const k of g.pp) { const x = k % W * S + S / 2, y = (k / W | 0) * S + S / 2, z = 3 + Math.sin(t * 7) * 0.5; c.fillStyle = 'rgba(255,61,110,.3)'; U.circ(c, x, y, 13 + Math.sin(t * 7) * 3); c.fill(); c.fillStyle = '#ff3d6e'; for (const [i, j] of [[0, -2], [0, -1], [1, -1], [0, 0], [1, 0], [-1, 1], [0, 1], [-2, 2], [-1, 2]]) c.fillRect(x + i * z - 1, y + j * z, z + 0.3, z + 0.3); c.fillStyle = '#3dffb0'; c.fillRect(x - 1, y - 3 * z, z, z); }
          for (const a of g.p) {
            const P = C.P[a.i]; if (a.z || P.out) continue; const x = a.x * S + S / 2, y = a.y * S + S / 2 + (Math.floor(t * 8 + a.i) % 2), big = a.m && g.w > 0 ? 1.35 : 1, peur = !a.m && g.w > 0;
            c.save(); c.translate(x, y); c.scale(big, big);
            if (a.i === C.me) { c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.strokeRect(-16, -16, 32, 32); }
            let hn = y - 22;
            if (a.m) { bouge = vu && Math.hypot(a.x - vu[0], a.y - vu[1]) > 0.002 ? 0.12 : bouge - dt; vu = [a.x, a.y]; souris(c, a.d); } else { chat(c, a.d, P.color, peur, peur && (g.w > 1.5 || t * 6 % 2 < 1)); const ch = GM.Skins.de('chapeau', P); GM.Skins.chapeau(c, ch, 0, -4, 13, P.color); hn -= GM.Skins.haut(ch, 13); }
            c.restore();
            c.font = '8px ' + F; c.textAlign = 'center'; c.strokeStyle = '#05030a'; c.lineWidth = 4; c.strokeText(P.name, x, hn); c.fillStyle = '#fff'; c.fillText(P.name, x, hn);
          }
          // lignes de balayage d'un écran de borne
          c.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < H * S; y += 4) c.fillRect(0, y, W * S, 1.5);
        },
      };
    },
  });
})();
