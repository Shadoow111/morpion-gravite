/* Pac-Man : Pac-man mange les miettes, les autres joueurs sont les fantômes. Dans le code et les cartes enregistrées, « souris » = Pac-man, « chat » = fantôme, « piment » = Gomme.
   Carte classique avec tunnel, ou labyrinthes fabriqués à chaque partie. Habillage demandé : fond noir, murs en traits bleus, pastilles saumon.
   Cases : 0 couloir, 1 mur, 2 porte et 3 intérieur de la maison des chats (la souris n'y entre pas, les chats ne font qu'en sortir). */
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
  /** La même, élargie pour remplir un écran : 42 × 27, moitié gauche seulement (la droite est son reflet). */
  const LARGE = `
#####################
#...................#
#.####.######.#####.#
#o####.######.#####.#
#....................
#.####.##.###.##.####
#.####.##.###.##.####
#......##.....##....#
######.######.#####.#
######.######.#####.#
######.##.....##     
######.##.###.## ###=
######.##.###.## #___
      ........   #___
######.##.###.## #___
######.##.###.## ####
######.##.....##     
######.######.## ####
######.######.## ####
#...................#
#.####.##.###.#####.#
#.####.##.###.#####.#
#o.....##........... 
#.###########.##.####
#.###########.##.####
#....................
#####################`.slice(1).split('\n').map((l) => l + [...l].reverse().join(''));
  /** Carte classique d'origine, 28 × 31 : . miette, o piment, = porte, _ maison des chats. La ligne 14 est le tunnel : on sort d'un côté, on rentre de l'autre. */
  const CLASSIQUE = `
############################
#............##............#
#.####.#####.##.#####.####.#
#o####.#####.##.#####.####o#
#.####.#####.##.#####.####.#
#..........................#
#.####.##.########.##.####.#
#.####.##.########.##.####.#
#......##....##....##......#
######.##### ## #####.######
######.##### ## #####.######
######.##          ##.######
######.## ###==### ##.######
######.## #______# ##.######
      .   #______#   .      
######.## #______# ##.######
######.## ######## ##.######
######.##          ##.######
######.## ######## ##.######
######.## ######## ##.######
#............##............#
#.####.#####.##.#####.####.#
#.####.#####.##.#####.####.#
#o..##.......  .......##..o#
###.##.##.########.##.##.###
###.##.##.########.##.##.###
#......##....##....##......#
#.##########.##.##########.#
#.##########.##.##########.#
#..........................#
############################`.slice(1).split('\n');
  class G extends GM.Base {
    constructor(c, P) {
      super(c, P); this.inf = c.mode === 'infection'; this.life = c.lives; this.pw = 0; const Z = c.mapSize === 'perso' && c.perso ? GM.Perso.souris(c.perso) : null;
      this.dep = null; this.v = 6.6; if (c.mapSize === 'classique' || c.mapSize === 'origine') this.classique(c.mapSize === 'origine' ? CLASSIQUE : LARGE); else if (Z) { Object.assign(this, { W: Z.W, H: Z.H, g: Z.g, cx: Z.cx, cy: Z.cy, home: Z.home, dot: new Set(Z.miettes), pep: new Set(Z.piments) }); this.tot = this.dot.size; } else this.fabriquer(c);
      const un = this.inf ? U.int(0, P.length - 1) : -1; this.de = 0; this.plein = this.inf ? [[...this.dot], [...this.pep]] : null; // Infection : un Pac-man au hasard, et de quoi remettre des miettes
      this.a = P.map((p, i) => ({ i, m: this.inf ? i === un : p.team === 0, d: 3, w: -1, dead: 0 })); this.spawn();
    }
    classique(L) {
      const W = this.W = L[0].length, x = this.cx = (W - 1) / 2, y = this.cy = L.findIndex((l) => l.startsWith(' ')); this.H = L.length; this.g = L.map((l) => [...l].map((q) => ({ '#': 1, '=': 2, _: 3 }[q] || 0))); this.home = [x, L === LARGE ? 22 : 23]; this.v = 9.9; // cases plus petites à l'écran : on en parcourt plus
      this.dep = [[x, y], [x - 2, y], [x + 2, y], [x - 1, y - 1], [x + 1, y - 1], [x - 1, y + 1], [x + 1, y + 1]]; /* tous dans la maison */ this.dot = new Set(); this.pep = new Set(); L.forEach((l, j) => [...l].forEach((q, i) => { if (q === '.') this.dot.add(i + j * W); if (q === 'o') this.pep.add(i + j * W); })); this.tot = this.dot.size;
    }
    /** Pose un personnage ; une position en ,5 est à cheval sur deux cases, comme s'il marchait déjà vers la droite. */
    pose(a, [x, y]) { a.x = x; a.y = a.cy = a.ty = y; a.cx = Math.floor(x); a.tx = Math.ceil(x); a.d = 3; a.w = -1; }
    tour(x) { return (x + this.W) % this.W; }
    /** Peut-on aller en (x, y) dans la direction d ? Les bords communiquent par le tunnel. */
    passe(x, y, chat, d) { const v = this.g[y][this.tour(x)]; return !v || (chat && v > 1 && !(v === 2 && d === 1)); }
    fabriquer(c) {
      const [W, H] = { petite: [15, 13], moyenne: [21, 15], grande: [29, 19] }[c.mapSize] || [21, 15]; this.W = W; this.H = H; this.g = maze(W, H); this.cx = (W - 1) / 2; this.cy = (H - 1) / 2 | 0;
      const q = [[this.cx, this.cy]], seen = new Set([this.cx + this.cy * W]); while (q.length) { const [x, y] = q.shift(); for (let d = 0; d < 4; d++) { const X = x + DX[d], Y = y + DY[d], k = X + Y * W; if (!this.g[Y][X] && !seen.has(k)) { seen.add(k); q.push([X, Y]); } } }
      this.dot = new Set(); for (const k of seen) { const x = k % W, y = k / W | 0; if (Math.abs(x - this.cx) > 2 || Math.abs(y - this.cy) > 1) this.dot.add(k); } this.pep = new Set(); for (const [x, y] of [[1, 1], [W - 2, 1], [1, H - 2], [W - 2, H - 2]]) { let b = null, bd = 99; for (const k of this.dot) { const d = Math.abs(k % W - x) + Math.abs((k / W | 0) - y); if (d < bd) { bd = d; b = k; } } if (b !== null) { this.dot.delete(b); this.pep.add(b); } }
      this.tot = this.dot.size; let far = 0; this.home = [this.cx, this.cy]; for (const k of this.dot) { const x = k % W, y = k / W | 0; if (x === this.cx || Math.abs(x - this.cx) < 2) if (y - this.cy > far) { far = y - this.cy; this.home = [x, y]; } }
    }
    spawn() { let n = 0; for (const a of this.a) { this.pose(a, a.m ? this.home : this.dep ? this.dep[n++ % this.dep.length] : [this.cx - 2 + (n++ % 5), this.cy]); a.dead = 0; } this.hold = 1.4; this.pw = 0; }
    /** Infection : i devient Pac-man, l'ancien rejoint les fantômes. de : début de son règne ; au bout de dix secondes, il ralentit peu à peu. */
    relais(i) { for (const a of this.a) a.m = a.i === i; this.de = this.t; this.spawn(); }
    dist(tx, ty, chat) { const W = this.W, D = new Int16Array(W * this.H).fill(9999), q = [this.tour(tx) + ty * W]; D[q[0]] = 0; for (let n = 0; n < q.length; n++) { const k = q[n], x = k % W, y = k / W | 0; for (let d = 0; d < 4; d++) { const Y = y + DY[d]; if (Y < 0 || Y >= this.H || !this.passe(x + DX[d], Y, chat)) continue; const K = this.tour(x + DX[d]) + Y * W; if (D[K] === 9999) { D[K] = D[k] + 1; q.push(K); } } } return D; }
    step(dt) {
      const left = this.cfg.duration - this.t; this.info = `${Math.max(0, Math.ceil(left))} s · ` + (this.inf ? `Pac-man : ${this.P[this.a.find((a) => a.m).i].name}` : `${this.dot.size} miettes · ${'♥'.repeat(this.life)}`); if (this.hold > 0) { this.hold -= dt; return; }
      const M = this.a.find((a) => a.m); if (left <= 0) return this.finish(this.inf ? null : 'Temps écoulé : les fantômes gagnent !'); this.pw = Math.max(0, this.pw - dt);
      for (const a of this.a) {
        const P = this.P[a.i]; if (P.out) continue; if (a.dead > 0) { a.dead -= dt; if (a.dead <= 0) this.pose(a, [this.cx, this.cy]); continue; }
        let v = this.v * (a.m ? this.cfg.pacSpeed * (this.inf ? U.clamp(1.12 - (this.t - this.de) * 0.012, 0.74, 1) : 1) : this.cfg.ghostSpeed * (this.pw > 0 ? 0.62 : 1)) * dt;
        const k = P.k; if (!this.bot(a.i)) { if (k & 15) { const l = [1, 2, 4, 8]; const n = l.findIndex((b, d) => k & b && d !== a.lk); if (n >= 0 && !(a.lk >= 0 && k & l[a.lk] && this.pressed(a, n))) a.w = n; if (!(k & l[a.lk])) a.lk = n; } }
        while (v > 0) {
          const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.abs(dx) + Math.abs(dy); if (d > v) { a.x += Math.sign(dx) * v; a.y += Math.sign(dy) * v; if (a.w >= 0 && a.w === (a.d ^ 1)) { const ox = a.tx, oy = a.ty; a.tx = a.cx; a.ty = a.cy; a.cx = ox; a.cy = oy; a.d = a.w; } v = 0; } else {
            a.x = a.cx = a.tx = this.tour(a.tx); a.y = a.cy = a.ty; v -= d; if (a.m) this.eat(a); if (this.over) return; if (this.bot(a.i)) this.think(a, M);
            const ok = (q) => q >= 0 && this.passe(a.cx + DX[q], a.cy + DY[q], !a.m, q); if (ok(a.w)) a.d = a.w; else if (!ok(a.d)) break; a.tx = a.cx + DX[a.d]; a.ty = a.cy + DY[a.d];
          }
        }
        const ex = Math.abs(a.x - M.x); if (!a.m && Math.hypot(Math.min(ex, this.W - ex), a.y - M.y) < (this.dep ? 0.85 : 0.65)) { if (this.pw > 0) { a.dead = 5; if (!this.inf) this.sc[M.i] += 50; this.ev('pick', a.x, a.y); this.say(`${this.P[M.i].name} croque ${this.P[a.i].name} !`); } else if (this.inf) { this.ev('bad', M.x, M.y); this.say(`${this.P[a.i].name} croque ${this.P[M.i].name} et devient Pac-man !`); return this.relais(a.i); } else { this.life--; this.sc[a.i] += 100; this.ev('bad', M.x, M.y); this.say(`${this.P[a.i].name} attrape Pac-man !`); if (this.life <= 0) return this.finish('Les fantômes gagnent !'); this.spawn(); return; } }
      }
    }
    pressed() { return false; }
    eat(a) { const k = a.cx + a.cy * this.W; if (this.dot.delete(k)) { this.sc[a.i] += 1; if (this.dot.size % 2) this.ev('tick'); if (!this.dot.size) { if (this.inf) { this.dot = new Set(this.plein[0]); this.pep = new Set(this.plein[1]); this.say('Tout est mangé : voilà d’autres miettes !'); } else this.finish('Pac-man a tout mangé !'); } } if (this.pep.delete(k)) { this.pw = this.cfg.powerDur; this.ev('win', a.x, a.y); this.say('Gomme ! Pac-man devient géant'); } }
    think(a, M) {
      const lv = this.cfg.bot, o = [0, 1, 2, 3].filter((d) => this.passe(a.cx + DX[d], a.cy + DY[d], !a.m, d)); if (Math.random() < [0.4, 0.15, 0.03][lv]) { a.w = U.pick(o); return; } const W = this.W, at = (d) => this.tour(a.cx + DX[d]) + (a.cy + DY[d]) * W;
      if (!a.m) { const mates = this.a.filter((q) => !q.m), n = mates.indexOf(a); let tx = M.cx, ty = M.cy; if (n % 3 === 1) for (let s = 0; s < 4; s++) if (this.passe(tx + DX[M.d], ty + DY[M.d])) { tx += DX[M.d]; ty += DY[M.d]; } const D = this.dist(tx, ty, true), s = this.pw > 0 ? -1 : 1; o.sort((p, q) => s * (D[at(p)] - D[at(q)]) + (n > 1 ? (p === (a.d ^ 1) ? 2 : 0) - (q === (a.d ^ 1) ? 2 : 0) : 0)); a.w = o[0]; return; }
      const cats = this.a.filter((q) => !q.m && q.dead <= 0 && !this.P[q.i].out).map((q) => this.dist(q.cx, q.cy, true)), me = this.dist(a.cx, a.cy); let b = null, bs = 1e9; for (const S of [this.dot, this.pep]) for (const k of S) { const dg = Math.min(99, ...cats.map((D) => D[k])), s = me[k] + (this.pw > 0 ? 0 : dg < me[k] ? 25 : 0) - (S === this.pep ? 4 : 0); if (s < bs) { bs = s; b = k; } }
      const T = b === null ? me : this.dist(b % W, b / W | 0); o.sort((p, q) => { const f = (d) => { const c = Math.min(99, ...cats.map((D) => D[at(d)])); return T[at(d)] + (this.pw > 0.8 ? 0 : c < 5 ? (5 - c) * 14 : 0); }; return f(p) - f(q); }); a.w = o[0];
    }
    drop(i) { if (!this.a[i].m) return; if (this.inf) { const l = this.active(); if (l.length) this.relais(U.pick(l)); } else this.finish('Pac-man est parti : les fantômes gagnent !'); }
    view() { return { W: this.W, H: this.H, cx: this.cx, cy: this.cy, g: this.g.map((r) => r.join('')).join(''), d: [...this.dot], pp: [...this.pep], p: this.a.map((a) => ({ i: a.i, x: U.r2(a.x), y: U.r2(a.y), d: a.d, m: a.m ? 1 : 0, z: a.dead > 0 ? 1 : 0 })), w: U.r1(this.pw), h: this.hold > 0 ? 1 : 0 }; }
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
  (GM.Impose = GM.Impose || {}).souris = { team: 0, nom: 'Pac-man', mot: 'Skin imposé : il ne peut pas être modifié.', img: () => rond(0).toDataURL() };
  GM.engine('souris', {
    create: (c, P) => new G(c, P), lerp: ['p'], jump: 2.5, hud: 'left', pads: 'UDLR', pad4: true, board: ['mapSize'],
    keys: '{MOVE} : se diriger',
    theme: { bg: '#000000', fg: '#ffffff', ac: '#ffff00', panel: 'rgba(0,0,30,.92)', font: "'Press Start 2P',monospace", gfont: 'Press+Start+2P', rad: '0px' },
    client(C) {
      let t = 0; const S = 32, F = "'Press Start 2P',monospace";
      let bouge = 0, vu = null; // la souris mâche tant qu'elle avance, et garde la bouche ouverte à l'arrêt
      const souris = (c, d) => { c.save(); if (d === 2) c.scale(-1, 1); else if (d < 2) c.rotate(d ? Math.PI / 2 : -Math.PI / 2); c.drawImage(rond(bouge > 0 ? [0, 1, 2, 1][Math.floor(t * 14) % 4] : 0), -14.7, -14.7, 29.4, 29.4); c.restore(); };
      /** Contour d'un ensemble de cases, rentré de « retrait » (en cases) et aux coins arrondis. dedans(x, y) sur la grille élargie de 5 cases. */
      const contour = (P, W, H, dedans, retrait, rayon) => {
        const N = [[0, 1], [-1, 0], [0, -1], [1, 0]], E = new Map(), cle = (x, y) => x + ',' + y; // côtés haut, droite, bas, gauche, parcourus dans le sens horaire
        for (let y = -5; y < H + 5; y++) for (let x = -5; x < W + 5; x++) if (dedans(x, y)) [[x, y, 1, 0, x, y - 1], [x + 1, y, 0, 1, x + 1, y], [x + 1, y + 1, -1, 0, x, y + 1], [x, y + 1, 0, -1, x - 1, y]].forEach(([a, b, u, v, X, Y], n) => { if (!dedans(X, Y)) { const k = cle(a, b); if (!E.has(k)) E.set(k, []); E.get(k).push({ a, b, u, v, n, r: retrait(X, Y) }); } });
        while (E.size) {
          let L = E.values().next().value, e = L[0]; const T = [];
          while (e) { T.push(e); L.splice(L.indexOf(e), 1); if (!L.length) E.delete(cle(e.a, e.b)); L = E.get(cle(e.a + e.u, e.b + e.v)); const n = e.n; e = L && (L.find((q) => q.n === (n + 1) % 4) || L[0]); }
          const V = []; T.forEach((q, i) => { const o = T[(i || T.length) - 1]; if (o.n !== q.n) V.push([(q.a + N[o.n][0] * o.r + N[q.n][0] * q.r) * S, (q.b + N[o.n][1] * o.r + N[q.n][1] * q.r) * S]); });
          const z = V[V.length - 1]; P.moveTo((z[0] + V[0][0]) / 2, (z[1] + V[0][1]) / 2); V.forEach((q, i) => { const s = V[(i + 1) % V.length]; P.arcTo(q[0], q[1], s[0], s[1], rayon * S); }); P.closePath();
        }
      };
      let murs = null, vus = '';
      /** Traits des murs : le tour des blocs, et un second trait autour de la carte. Calculés une fois par labyrinthe. */
      const tracer = (g) => {
        const { W, H } = g, cl = g.g.includes('2'), P = new Path2D(), v = (x, y) => (y < 0 || y >= H ? '1' : x < 0 || x >= W ? (x > -3 && x < W + 2 && g.g[y * W] === '0' ? '0' : '1') : g.g[x + y * W]), mur = (x, y) => x < -3 || y < -3 || x >= W + 3 || y >= H + 3 || v(x, y) === '1';
        contour(P, W, H, mur, (x, y) => (v(x, y) !== '0' ? 0.05 : cl ? 0.55 : 0.24), 0.26);
        const plein = (x, y) => { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (!mur(x + i, y + j)) return false; return true; }, vide = new Set(), q = [[-3, -3]]; // le vide autour de la carte, de proche en proche
        while (q.length) { const [x, y] = q.pop(), k = x + ',' + y; if (vide.has(k) || x < -4 || y < -4 || x > W + 3 || y > H + 3 || !plein(x, y)) continue; vide.add(k); q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
        contour(P, W, H, (x, y) => vide.has(x + ',' + y), () => (cl ? -0.13 : -0.07), 0.26); return P;
      };
      return {
        draw(c, w, h, g, dt) {
          t += dt; const { W, H } = g, cl = g.g.includes('2'), T = cl ? 1.9 : 1.12; c.fillStyle = '#000'; c.fillRect(0, 0, w, h); C.fit(c, W * S, H * S); if (vus !== g.g) { vus = g.g; murs = tracer(g); }
          c.save(); c.beginPath(); c.rect(0, 0, W * S, H * S); c.clip();
          c.strokeStyle = '#2121de'; c.lineWidth = cl ? 4 : 3; c.stroke(murs);
          c.fillStyle = '#ffb8de'; if (cl) { const i = g.g.indexOf('2'); c.fillRect(i % W * S, ((i / W | 0) + 0.72) * S, 2 * S, 7); } else { c.strokeStyle = '#ffb8de'; c.lineWidth = 2; c.strokeRect((g.cx - 2) * S, (g.cy + 0.5 - 1.1) * S, 5 * S, 2.2 * S); }
          // miettes (petits carrés) et piments (grosses pastilles qui clignotent)
          c.fillStyle = '#ffb897'; for (const k of g.d) c.fillRect(k % W * S + S / 2 - 4, (k / W | 0) * S + S / 2 - 4, 8, 8);
          if (g.h || t * 2.4 % 1 < 0.7) for (const k of g.pp) { const x = k % W * S, y = (k / W | 0) * S; for (const [a, l] of [[0, 4], [1, 6], [2, 8], [6, 6], [7, 4]]) c.fillRect(x + (8 - l) * 2, y + a * 4, l * 4, a === 2 ? 16.5 : 4.5); }
          if (g.h) { c.font = `${cl ? 30 : 20}px ${F}`; c.textAlign = 'center'; c.lineWidth = 8; c.strokeStyle = '#000'; const x = (g.cx + 0.5) * S, y = (cl ? g.cy + 3.95 : g.cy + 2.9) * S; c.strokeText('READY!', x, y); c.fillStyle = '#ffff00'; c.fillText('READY!', x, y); }
          for (const a of g.p) {
            const P = C.P[a.i]; if (a.z || P.out) continue; if (a.m) { bouge = vu && Math.hypot(a.x - vu[0], a.y - vu[1]) > 0.002 ? 0.12 : bouge - dt; vu = [a.x, a.y]; }
            for (const dx of a.x < 1 ? [0, W] : a.x > W - 2 ? [0, -W] : [0]) { // dans le tunnel, on le voit des deux côtés
            const x = (a.x + dx) * S + S / 2, y = a.y * S + S / 2 + (Math.floor(t * 8 + a.i) % 2), big = T * (a.m && g.w > 0 ? (cl ? 1.2 : 1.35) : 1), peur = !a.m && g.w > 0;
            c.save(); c.translate(x, y); c.scale(big, big);
                        let hn = y - 14 * T - 7;
            if (a.m) souris(c, a.d); else { if (peur) c.translate(Math.sin(t * 45) * 1.2, 0); const id = GM.Skins.de('fantomes', P); if (id !== 'classique') c.scale(1.08, 1.08); /* leur bord sombre se perd dans le fond noir */ GM.Fantomes.dessiner(c, id, P.color, a.d, peur && (g.w > 1.5 || t * 6 % 2 < 1)); if (id !== 'classique') hn -= 7 * T; }
            c.restore();
            c.font = `${cl ? 15 : 9}px ${F}`; c.textAlign = 'center'; c.strokeStyle = '#000'; c.lineWidth = cl ? 6 : 4; c.strokeText(P.name, x, hn); c.fillStyle = a.i === C.me ? '#ffff00' : '#fff'; c.fillText(P.name, x, hn);
            }
          }
          c.restore();
        },
      };
    },
  });
})();
