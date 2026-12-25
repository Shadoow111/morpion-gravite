/* Mini-golf vu de dessus : vingt-quatre trous dessinés pour ce jeu, tirés au hasard. Habillage : papier découpé. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, W = 1000, H = 600, BR = 9;
  // f : contour du green ; w : murs [x,y,l,h] ; s : sable ; e : eau ; m : obstacles mobiles [x,y,l,h,dx,dy,vitesse] ; p : par
  // r : bras tournants [x,y,rayon,nombre de bras,vitesse, amplitude si balancier] ; a : ascenseurs (mêmes champs que m) ; t : tapis roulants [x,y,l,h,vx,vy]
  const HOLES = [
    { n: 'La Mise en jambes', s0: [120, 300], h: [860, 300], w: [[480, 200, 30, 200]], s: [], e: [], m: [], p: 2 },
    { n: 'Le Coude', s0: [120, 480], h: [860, 120], w: [[300, 240, 30, 360], [620, 0, 30, 360]], s: [[380, 380, 180, 120]], e: [], m: [], p: 3 },
    { n: 'La Mare', s0: [110, 300], h: [890, 300], w: [], s: [[760, 90, 120, 90], [760, 420, 120, 90]], e: [[360, 170, 280, 260]], m: [], p: 2 },
    { n: 'Le Passe-plat', s0: [110, 120], h: [880, 480], w: [[340, 0, 26, 230], [340, 370, 26, 230], [660, 0, 26, 230], [660, 370, 26, 230]], s: [], e: [], m: [[490, 60, 26, 130, 0, 340, 1.1]], p: 3 },
    { n: 'L’Escargot', s0: [110, 520], h: [500, 300], w: [[200, 160, 26, 440], [200, 160, 600, 26], [780, 160, 26, 330], [360, 464, 446, 26], [360, 280, 26, 200]], s: [[590, 370, 130, 60]], e: [], m: [], p: 4 },
    { n: 'Les Tambours', s0: [100, 300], h: [900, 300], w: [[250, 120, 60, 60], [250, 420, 60, 60], [420, 270, 60, 60], [590, 120, 60, 60], [590, 420, 60, 60]], s: [], e: [[770, 60, 60, 140], [770, 400, 60, 140]], m: [], p: 2 },
    { n: 'Le Métronome', s0: [100, 480], h: [890, 110], w: [[500, 260, 500, 26]], s: [[90, 90, 220, 130]], e: [[560, 330, 330, 90]], m: [[380, 40, 26, 150, 0, 370, 1.5], [700, 20, 22, 90, 0, 140, 2]], p: 3 },
    { n: 'Le Pont', s0: [100, 300], h: [900, 300], w: [[760, 200, 24, 80], [760, 320, 24, 80]], s: [], e: [[320, 40, 340, 210], [320, 350, 340, 210]], m: [[480, 262, 24, 34, 0, 42, 1.6]], p: 2 },
    { n: 'Le Bouquet final', s0: [90, 90], h: [890, 510], w: [[220, 0, 24, 400], [440, 200, 24, 400], [660, 0, 24, 400]], s: [[260, 60, 140, 90]], e: [[490, 470, 140, 90]], m: [[250, 480, 90, 20, 90, 0, 1.4], [700, 440, 20, 110, 100, 0, 1.2]], p: 4 },
    { n: 'Le Zigzag', s0: [100, 100], h: [900, 500], w: [[240, 0, 26, 420], [490, 180, 26, 420], [740, 0, 26, 420]], s: [[300, 470, 130, 80]], e: [], m: [], p: 4 },
    { n: 'La Fourche', s0: [100, 300], h: [900, 300], w: [[320, 200, 360, 26], [320, 374, 360, 26], [320, 226, 26, 148]], s: [[440, 60, 140, 90]], e: [[440, 450, 140, 100]], m: [], p: 3 },
    { n: 'L’Île', s0: [100, 300], h: [780, 300], w: [], s: [[860, 250, 90, 100]], e: [[640, 130, 280, 90], [640, 380, 280, 90]], m: [], p: 2 },
    { n: 'Les Portes battantes', s0: [100, 300], h: [900, 300], w: [[330, 0, 26, 180], [330, 420, 26, 180], [640, 0, 26, 180], [640, 420, 26, 180]], s: [], e: [], m: [[332, 180, 22, 120, 0, 120, 1.3], [642, 300, 22, 120, 0, -120, 1.7]], p: 3 },
    { n: 'La Grande Plage', s0: [100, 500], h: [900, 100], w: [[470, 260, 60, 80]], s: [[250, 200, 200, 250], [560, 130, 200, 250]], e: [], m: [], p: 3 },
    { n: 'Le Couloir', s0: [100, 300], h: [900, 300], w: [[220, 200, 560, 26], [220, 374, 560, 26]], s: [], e: [], m: [[488, 226, 24, 60, 0, 88, 2.2]], p: 2 },
    { n: 'Les Deux Lacs', s0: [100, 90], h: [890, 500], w: [[480, 250, 40, 100]], s: [[760, 300, 120, 80]], e: [[220, 200, 220, 400], [560, 0, 220, 400]], m: [], p: 4 },
    { n: 'La Herse', s0: [100, 300], h: [900, 300], w: [], s: [], e: [[420, 0, 160, 80], [420, 520, 160, 80]], m: [[300, 80, 24, 140, 0, 300, 1.2], [488, 380, 24, 140, 0, -300, 1.6], [676, 80, 24, 140, 0, 300, 2]], p: 3 },
    { n: 'La Forteresse', s0: [90, 300], h: [800, 300], w: [[660, 170, 280, 26], [660, 404, 280, 26], [660, 170, 26, 90], [660, 340, 26, 90], [360, 140, 30, 110], [360, 350, 30, 110]], s: [[450, 250, 120, 100]], e: [], m: [[610, 250, 22, 50, 0, 50, 1.5]], p: 3 },
    { n: 'Le Moulin', s0: [110, 300], h: [890, 300], w: [[486, 0, 28, 165], [486, 435, 28, 165]], s: [], e: [], m: [], r: [[500, 300, 105, 4, 0.8]], p: 3 },
    { n: 'L’Ascenseur', s0: [110, 480], h: [890, 480], w: [[250, 150, 26, 180]], s: [[760, 120, 140, 110]], e: [[360, 100, 280, 500]], m: [], a: [[290, 410, 120, 140, 300, 0, 0.9]], p: 3 },
    { n: 'Les Tourniquets', s0: [90, 300], h: [910, 300], w: [], s: [], e: [], m: [], r: [[290, 160, 115, 2, 1.3], [290, 440, 115, 2, -1.3], [530, 300, 140, 2, 1], [750, 160, 115, 2, -1.5], [750, 440, 115, 2, 1.5]], p: 3 },
    { n: 'Les Balanciers', s0: [90, 300], h: [910, 300], w: [[487, 0, 26, 210], [487, 390, 26, 210]], s: [], e: [], m: [], r: [[320, 0, 330, 1, 1.5, 0.42], [680, 600, 330, 1, 1.8, 0.42]], p: 3 },
    { n: 'Les Tapis roulants', s0: [90, 90], h: [910, 510], w: [], s: [], e: [[250, 520, 110, 80], [445, 0, 110, 80], [640, 520, 110, 80]], m: [], t: [[250, 0, 110, 520, 0, 130], [445, 80, 110, 520, 0, -150], [640, 0, 110, 520, 0, 130]], p: 3 },
    { n: 'La Fête foraine', s0: [90, 520], h: [900, 90], w: [[430, 210, 26, 390]], s: [], e: [[600, 0, 130, 470]], m: [], r: [[240, 300, 115, 4, 0.9], [443, 0, 140, 1, 1.6, 0.8]], a: [[535, 60, 110, 130, 150, 0, 0.9]], t: [[780, 260, 180, 200, 0, -120]], p: 4 },
  ];
  // Ailes de moulin, tourniquets et balanciers : [angle, vitesse de rotation] de chaque bras
  const EP = 8, bras = (r, t) => (r[5] ? [[(r[1] < H / 2 ? 1 : -1) * Math.PI / 2 + r[5] * Math.sin(t * r[4]), r[5] * r[4] * Math.cos(t * r[4])]] : Array.from({ length: r[3] }, (_, k) => [t * r[4] + k * 2 * Math.PI / r[3], r[4]]));
  const moyeu = (r) => (r[3] > 2 ? 24 : 14);
  const sol = (L, x, y, t) => (L.a || []).find((m) => inR(mob(m, t), x, y));
  const dansEau = (L, x, y, t) => L.e.some((r) => inR(r, x, y)) && !sol(L, x, y, t);
  /** Déplace une balle portée par un ascenseur (au-dessus de l'eau) ou un tapis roulant. */
  function porter(L, b, t, q) {
    const m = L.a && L.e.some((r) => inR(r, b.x, b.y)) && L.a.find((z) => inR(mob(z, t - q), b.x, b.y));
    if (m) { const a = mob(m, t - q), z = mob(m, t); b.x += z[0] - a[0]; b.y += z[1] - a[1]; }
    const k = (L.t || []).find((r) => inR(r, b.x, b.y)); if (k) { b.x += k[4] * q; b.y += k[5] * q; }
  }
  const mob = (m, t) => { const k = (Math.sin(t * m[6]) + 1) / 2; return [m[0] + m[4] * k, m[1] + m[5] * k, m[2], m[3]]; };
  // Une mare ou un sable peut avoir un contour libre (r.pts) : r garde alors son cadre [x, y, l, h]
  const inR = (r, x, y) => x > r[0] && x < r[0] + r[2] && y > r[1] && y < r[1] + r[3] && (!r.pts || GM.Perso.dansPoly(r.pts, x, y));
  /** À moins de m du bord, ou dedans. */
  const pres = (r, m, x, y) => inR([r[0] - m, r[1] - m, r[2] + 2 * m, r[3] + 2 * m], x, y) && (!r.pts || inR(r, x, y) || GM.Perso.distPoly(r.pts, x, y) < m);
  // Bonus rares posés sur le green : le premier dont la balle passe dessus le garde
  const BON = [['−1', 'un coup en moins', '#ffd23f'], ['🧲', 'trou aimanté jusqu’à la fin du trou', '#ff6b8b'], ['👻', 'le prochain coup traverse les murs', '#b9a5ff']];
  /** Distance jusqu'au trou en contournant murs et mares (grille de 20 px), pour les robots. */
  const PAS = 20, NX = W / PAS, NY = H / PAS;
  function carte(L) {
    if (L.dist) return L.dist;
    const D = (L.dist = new Float32Array(NX * NY).fill(1e4)), passe = (L.a || []).map((m) => [Math.min(m[0], m[0] + m[4]), Math.min(m[1], m[1] + m[5]), m[2] + Math.abs(m[4]), m[3] + Math.abs(m[5])]), pris = (i, j) => L.w.concat(passe.some((r) => inR(r, i * PAS + PAS / 2, j * PAS + PAS / 2)) ? [] : L.e).some((r) => pres(r, BR, i * PAS + PAS / 2, j * PAS + PAS / 2));
    const k0 = Math.floor(L.h[0] / PAS) + Math.floor(L.h[1] / PAS) * NX, q = [k0]; D[k0] = 0;
    for (let n = 0; n < q.length; n++) { const k = q[n], i = k % NX, j = (k / NX) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const x = i + a, y = j + b, z = x + y * NX, d = D[k] + PAS * (a && b ? 1.414 : 1); if (x >= 0 && y >= 0 && x < NX && y < NY && d < D[z] && !pris(x, y)) { D[z] = d; q.push(z); } } }
    return D;
  }
  /** Trous de la partie : ceux du jeu, ou ceux de la carte personnalisée. */
  const trous = (c) => (c.map === 'perso' && c.perso ? GM.Perso.golf(c.perso) : HOLES);
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.H = trous(c); this.order = this.H === HOLES ? U.shuffle(HOLES.map((_, i) => i)).slice(0, c.holes) : this.H.map((_, i) => i); this.n = -1; this.next(); }
    next() {
      this.n++;
      if (this.n >= this.order.length) { this.finish(null, true); return; }
      this.L = this.H[this.order[this.n]]; this.ht = 0; this.pause = 0;
      this.b = this.P.map((p, i) => ({ i, x: this.L.s0[0], y: this.L.s0[1] + (i - (this.P.length - 1) / 2) * 4, vx: 0, vy: 0, n: 0, done: p.out, at: U.rnd(0.5, 2.5) }));
      this.bo = null; if (this.cfg.bonus && Math.random() * 100 < this.cfg.bonusRate) for (let k = 0; k < 60 && !this.bo; k++) { const x = U.rnd(60, W - 60), y = U.rnd(60, H - 60), far = (p, d) => Math.hypot(p[0] - x, p[1] - y) > d, big = (r) => [r[0] - 30, r[1] - 30, r[2] + 60, r[3] + 60]; if (far(this.L.s0, 200) && far(this.L.h, 110) && !this.L.w.concat(this.L.e, this.L.t || []).some((r) => inR(big(r), x, y))) this.bo = { x: Math.round(x), y: Math.round(y), k: U.int(0, BON.length - 1) }; }
      this.info = `Trou ${this.n + 1}/${this.order.length} · ${this.L.n} · par ${this.L.p}`;
    }
    live(k, v) { if (k !== 'holes' || this.H !== HOLES) return false; const more = U.shuffle(HOLES.map((_, i) => i).filter((i) => !this.order.includes(i))); while (this.order.length < v && more.length) this.order.push(more.pop()); this.order.length = Math.max(this.n + 1, Math.min(v, this.order.length)); this.info = `Trou ${this.n + 1}/${this.order.length} · ${this.L.n} · par ${this.L.p}`; return true; }
    input(i, a) { const b = this.b[i]; if (a.t !== 'tir' || !U.num(a.a) || !U.num(a.p) || !b || b.done || this.pause || Math.hypot(b.vx, b.vy) > 0) return; this.shoot(b, a.a, U.clamp(a.p, 0.03, 1)); }
    shoot(b, a, p) { const L = this.L; if (b.ox === undefined || !L.e.concat(L.t || []).some((r) => inR(r, b.x, b.y))) { b.ox = b.x; b.oy = b.y; } /* tombée à l'eau : retour au dernier endroit ferme */ if (b.g2) { b.g2 = 0; b.gh = 1; } b.vx = Math.cos(a) * p * 950; b.vy = Math.sin(a) * p * 950; b.n++; this.sc[b.i]++; this.ev('tock', b.x, b.y); }
    /** Avance une balle d'un pas ; sert aussi aux bots pour simuler leurs essais. */
    move(b, dt, t, quiet) {
      const L = this.L; let q = dt / 4; if (L.a || L.t) porter(L, b, t, dt);
      for (let n = 0; n < 4; n++) {
        b.x += b.vx * q; b.y += b.vy * q;
        if (b.x < BR) { b.x = BR; b.vx = Math.abs(b.vx) * 0.75; } if (b.x > W - BR) { b.x = W - BR; b.vx = -Math.abs(b.vx) * 0.75; }
        if (b.y < BR) { b.y = BR; b.vy = Math.abs(b.vy) * 0.75; } if (b.y > H - BR) { b.y = H - BR; b.vy = -Math.abs(b.vy) * 0.75; }
        for (const r of b.gh ? [] : L.w.concat(L.m.map((m) => mob(m, t)))) {
          const cx = U.clamp(b.x, r[0], r[0] + r[2]), cy = U.clamp(b.y, r[1], r[1] + r[3]); let dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy);
          if (d >= BR) continue;
          if (d < 0.01) { const l = [b.x - r[0], r[0] + r[2] - b.x, b.y - r[1], r[1] + r[3] - b.y], k = l.indexOf(Math.min(...l)); dx = [-1, 1, 0, 0][k]; dy = [0, 0, -1, 1][k]; b.x += dx * (l[k] + BR); b.y += dy * (l[k] + BR); } else { dx /= d; dy /= d; b.x = cx + dx * BR; b.y = cy + dy * BR; }
          const vn = b.vx * dx + b.vy * dy; if (vn < 0) { b.vx -= 1.75 * vn * dx; b.vy -= 1.75 * vn * dy; if (!quiet) this.ev('tock', b.x, b.y); }
        }
        if (L.r && !b.gh) for (const r of L.r) {
          const tape = (cx, cy, ray, om) => { let dx = b.x - cx, dy = b.y - cy; const d = Math.hypot(dx, dy); if (d >= ray + BR) return; if (d < 0.01) { dx = 1; dy = 0; } else { dx /= d; dy /= d; } b.x = cx + dx * (ray + BR); b.y = cy + dy * (ray + BR); const sx = -om * (cy - r[1]), sy = om * (cx - r[0]), vn = (b.vx - sx) * dx + (b.vy - sy) * dy; if (vn < 0) { b.vx -= 1.7 * vn * dx; b.vy -= 1.7 * vn * dy; if (!quiet) this.ev('tock', b.x, b.y); } };
          if (Math.hypot(b.x - r[0], b.y - r[1]) > r[2] + 40) continue;
          tape(r[0], r[1], moyeu(r), 0);
          for (const [a, om] of bras(r, t - dt + q * (n + 1))) { const c = Math.cos(a), s = Math.sin(a), k = U.clamp((b.x - r[0]) * c + (b.y - r[1]) * s, 0, r[2]); tape(r[0] + c * k, r[1] + s * k, EP, om); if (r[5]) tape(r[0] + c * r[2], r[1] + s * r[2], 22, om); }
        }
        const v = Math.hypot(b.vx, b.vy), hd = Math.hypot(b.x - L.h[0], b.y - L.h[1]);
        if (hd < 15 && v < 620) return 'in';
        if (b.mg && hd < 95 && v < 520) { b.vx += (L.h[0] - b.x) * 9 * q * 10; b.vy += (L.h[1] - b.y) * 9 * q * 10; b.vx *= 1 - 3 * q; b.vy *= 1 - 3 * q; }
        if (hd < 26 && v < 300) { b.vx += (L.h[0] - b.x) * 22 * q * 10; b.vy += (L.h[1] - b.y) * 22 * q * 10; }
      }
      if (dansEau(L, b.x, b.y, t)) return 'eau';
      const v = Math.hypot(b.vx, b.vy), f = L.s.some((r) => inR(r, b.x, b.y)) ? 1500 : 270, nv = Math.max(0, v - f * dt - v * 0.35 * dt);
      if (nv < 6) { b.vx = b.vy = 0; return 'stop'; } b.vx *= nv / v; b.vy *= nv / v; return '';
    }
    step(dt) {
      this.ht += dt;
      if (this.pause > 0) { this.pause -= dt; if (this.pause <= 0) this.next(); return; }
      for (const b of this.b) {
        if (b.done) continue;
        const bouge = b.vx || b.vy, L = this.L;
        if (bouge || L.r || L.a || L.t) {
          const r = this.move(b, dt, this.ht), z = this.bo;
          if (z && Math.hypot(b.x - z.x, b.y - z.y) < 28) { this.bo = null; if (z.k === 0) { this.sc[b.i] = Math.max(0, this.sc[b.i] - 1); b.n = Math.max(0, b.n - 1); } else if (z.k === 1) b.mg = 1; else b.g2 = 1; this.ev('pick', b.x, b.y); this.say(`${this.P[b.i].name} : ${BON[z.k][1]}`); }
          if (bouge && !b.vx && !b.vy && b.gh) { b.gh = 0; if (this.L.w.some((w) => inR([w[0] - BR, w[1] - BR, w[2] + 2 * BR, w[3] + 2 * BR], b.x, b.y))) { b.x = b.ox; b.y = b.oy; } }
          if (r === 'in') { b.done = true; b.x = this.L.h[0]; b.y = this.L.h[1]; b.vx = b.vy = 0; this.ev('pick', b.x, b.y); this.say(`${this.P[b.i].name} rentre en ${b.n} coup${b.n > 1 ? 's' : ''}`); } else if (r === 'eau') { this.ev('splash', b.x, b.y); b.x = b.ox ?? L.s0[0]; b.y = b.oy ?? L.s0[1]; b.vx = b.vy = 0; }
          if (!b.done && !b.vx && !b.vy && b.n >= this.cfg.maxStrokes) { b.done = true; this.sc[b.i]++; this.say(`${this.P[b.i].name} : limite de coups, +1`); }
          if (bouge) b.at = U.rnd(0.8, 2);
        }
        if (!bouge && !b.done) {
          if (this.bot(b.i) && (b.at -= dt) < 0 && !(L.a && sol(L, b.x, b.y, this.ht) && L.e.some((r) => inR(r, b.x, b.y)))) this.botShot(b); // sur l'ascenseur, un robot attend d'arriver
          if (this.ht > 90) { b.done = true; this.sc[b.i] += 2; }
        }
      }
      if (this.b.every((b) => b.done)) this.pause = 2.2;
    }
    botShot(b) {
      let best = null; const tries = [10, 26, 60][this.cfg.bot], L = this.L;
      for (let k = 0; k < tries; k++) {
        const base = Math.atan2(L.h[1] - b.y, L.h[0] - b.x), a = k % 3 ? U.rnd(0, 6.283) : base + U.rnd(-0.3, 0.3), p = U.rnd(0.2, 1), s = { x: b.x, y: b.y, vx: Math.cos(a) * p * 950, vy: Math.sin(a) * p * 950, gh: b.g2, mg: b.mg };
        let r = '', T = 0; for (let n = 0; n < 240 && !r; n++, T = this.ht + n / 40) r = this.move(s, 1 / 40, this.ht + n / 40, true);
        if (r === 'stop' && (L.a || L.t)) for (let n = 0; n < 200 && r !== 'eau'; n++) { const x = s.x, y = s.y; porter(L, s, T += 1 / 20, 1 / 20); if (dansEau(L, s.x, s.y, T)) r = 'eau'; if (L.t && x === s.x && y === s.y) break; }
        const d = r === 'in' ? -1000 : r === 'eau' ? 1e5 : carte(L)[U.clamp(Math.floor(s.x / PAS), 0, NX - 1) + U.clamp(Math.floor(s.y / PAS), 0, NY - 1) * NX];
        if (!best || d < best.d) best = { d, a, p };
      }
      const ici = carte(L)[U.clamp(Math.floor(b.x / PAS), 0, NX - 1) + U.clamp(Math.floor(b.y / PAS), 0, NY - 1) * NX];
      if (L.a && best.d > ici - 60 && (b.att = (b.att || 0) + 1) < 25) { b.at = 0.35; return; } // l'ascenseur n'est pas là : patienter
      b.att = 0; this.shoot(b, best.a + U.rnd(-1, 1) * [0.09, 0.035, 0.008][this.cfg.bot], best.p);
    }
    drop(i) { this.b[i].done = true; }
    view() { return { n: this.order[this.n] ?? this.order[this.order.length - 1], t: U.r2(this.ht), bo: this.bo, p: this.b.map((b) => ({ i: b.i, x: U.r1(b.x), y: U.r1(b.y), d: b.done ? 1 : 0, v: b.vx || b.vy ? 1 : 0, f: b.gh || b.g2 ? 1 : 0, m: b.mg ? 1 : 0 })) }; }
  }
  /* ---------- Dessin du parcours, commun à la partie et à l'éditeur ---------- */
  const cut = (c, r, col, rad = 10) => { c.fillStyle = 'rgba(60,50,20,.22)'; U.rr(c, r[0] + 4, r[1] + 6, r[2], r[3], rad); c.fill(); c.fillStyle = col; U.rr(c, r[0], r[1], r[2], r[3], rad); c.fill(); };
  const bord = (c, r, rad) => { if (!r.pts) return U.rr(c, r[0], r[1], r[2], r[3], rad); const P = r.pts, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; c.beginPath(); c.moveTo(...m(P[P.length - 1], P[0])); P.forEach((p, i) => c.quadraticCurveTo(p[0], p[1], ...m(p, P[(i + 1) % P.length]))); c.closePath(); };
  function decor(c, L, t) {
    cut(c, [-26, -26, W + 52, H + 52], '#e9a03b', 34); cut(c, [-12, -12, W + 24, H + 24], '#fff6e2', 24);
    c.fillStyle = '#7fb77e'; U.rr(c, 0, 0, W, H, 16); c.fill(); c.save(); U.rr(c, 0, 0, W, H, 16); c.clip(); c.fillStyle = '#8cc28a'; for (let i = -6; i < 12; i += 2) { c.beginPath(); c.moveTo(i * 100, 0); c.lineTo(i * 100 + 100, 0); c.lineTo(i * 100 + 500, H); c.lineTo(i * 100 + 400, H); c.fill(); } c.restore();
    for (const r of L.s) { c.save(); c.fillStyle = '#f2d59b'; bord(c, r, 40); c.fill(); if (r.pts) c.clip(); c.fillStyle = '#d9b871'; for (let k = 0; k < (r.pts ? Math.min(60, 14 + r[2] * r[3] / 2500) : 14); k++) c.fillRect(r[0] + 14 + (k * 47) % Math.max(1, r[2] - 28), r[1] + 12 + (k * 31) % Math.max(1, r[3] - 24), 4, 4); c.restore(); }
    for (const r of L.e) { c.save(); c.fillStyle = '#3f8fb0'; bord(c, r, 36); c.fill(); if (r.pts) c.clip(); c.strokeStyle = '#9ed3e3'; c.lineWidth = 3; for (let k = 0; k < 3; k++) { const y = r[1] + r[3] * (k + 1) / 4, o = Math.sin(t * 1.4 + k) * 8; c.beginPath(); c.moveTo(r[0] + r[2] * 0.25 + o, y); c.quadraticCurveTo(r[0] + r[2] / 2 + o, y - 10, r[0] + r[2] * 0.75 + o, y); c.stroke(); } c.restore(); }
    for (const r0 of L.t || []) { // tapis roulants : chevrons qui défilent ; un tapis couché se dessine debout, tourné d'un quart de tour
      cut(c, r0, '#8a7a66', 8); c.save(); let r = r0; if (r0[4]) { c.transform(0, 1, 1, 0, 0, 0); r = [r0[1], r0[0], r0[3], r0[2], 0, r0[4]]; }
      c.save(); U.rr(c, r[0], r[1], r[2], r[3], 8); c.clip(); const se = Math.sign(r[5]) || 1, o = ((t * r[5]) % 52 + 52) % 52; c.strokeStyle = '#e8d3a2'; c.lineWidth = 7; c.lineJoin = 'round';
      for (let y = r[1] - 60 + o; y < r[1] + r[3] + 60; y += 52) { c.beginPath(); c.moveTo(r[0] + r[2] * 0.26, y - 12 * se); c.lineTo(r[0] + r[2] / 2, y + 12 * se); c.lineTo(r[0] + r[2] * 0.74, y - 12 * se); c.stroke(); }
      c.restore(); c.fillStyle = '#5d5142'; c.fillRect(r[0], r[1], 7, r[3]); c.fillRect(r[0] + r[2] - 7, r[1], 7, r[3]); c.restore();
    }
    for (const m of L.a || []) { // ascenseurs : câble puis plateau
      c.strokeStyle = 'rgba(255,246,226,.75)'; c.lineWidth = 4; c.setLineDash([12, 9]); for (const k of [0.16, 0.84]) { c.beginPath(); c.moveTo(m[0], m[1] + m[3] * k); c.lineTo(m[0] + m[4] + m[2], m[1] + m[5] + m[3] * k); c.stroke(); } c.setLineDash([]);
      const r = mob(m, t), se = Math.cos(t * m[6]) > 0 ? 1 : -1; cut(c, r, '#d9a566', 10); c.strokeStyle = '#a87438'; c.lineWidth = 3; for (let x = r[0] + 24; x < r[0] + r[2] - 8; x += 24) { c.beginPath(); c.moveTo(x, r[1] + 5); c.lineTo(x, r[1] + r[3] - 5); c.stroke(); }
      const x = r[0] + r[2] / 2, y = r[1] + r[3] / 2; c.fillStyle = '#fff6e2'; U.circ(c, x, y, 24); c.fill(); c.fillStyle = '#5b4b8a'; c.beginPath(); c.moveTo(x + 15 * se, y); c.lineTo(x - 8 * se, y - 13); c.lineTo(x - 8 * se, y + 13); c.fill();
    }
    c.fillStyle = '#33423a'; U.circ(c, ...L.h, 15); c.fill();
    for (const r of L.w) cut(c, r, '#e4572e', 6);
    for (const m of L.m) cut(c, mob(m, t), '#5b4b8a', 6);
    for (const r of L.r || []) {
      const B = bras(r, t);
      for (const [dx, dy, om] of [[5, 8, 1], [0, 0, 0]]) for (const [a] of B) {
        c.save(); c.translate(r[0] + dx, r[1] + dy); c.rotate(a);
        if (om) { c.fillStyle = 'rgba(60,50,20,.25)'; U.rr(c, 0, -EP, r[2] + EP, EP * 2, 5); c.fill(); if (r[5]) { U.circ(c, r[2], 0, 22); c.fill(); } }
        else if (r[5]) { c.fillStyle = '#5b4b8a'; U.rr(c, 0, -EP, r[2], EP * 2, 5); c.fill(); c.fillStyle = '#e4572e'; U.circ(c, r[2], 0, 22); c.fill(); c.fillStyle = '#fff6e2'; U.circ(c, r[2], 0, 12); c.fill(); c.fillStyle = '#e4572e'; U.circ(c, r[2], 0, 5); c.fill(); }
        else if (r[3] > 2) { c.fillStyle = '#fff6e2'; U.rr(c, 0, -EP, r[2] + EP, EP * 2, 3); c.fill(); c.strokeStyle = '#a87438'; c.lineWidth = 2.5; c.stroke(); c.beginPath(); c.moveTo(0, 0); c.lineTo(r[2] + EP, 0); for (let x = 32; x < r[2]; x += 13) { c.moveTo(x, -EP); c.lineTo(x, EP); } c.stroke(); }
        else { c.fillStyle = '#5b4b8a'; U.rr(c, 0, -EP, r[2] + EP, EP * 2, 8); c.fill(); c.fillStyle = '#ffd23f'; for (let x = 30; x < r[2]; x += 34) c.fillRect(x, -EP, 14, EP * 2); }
        c.restore();
      }
      const R = moyeu(r); c.fillStyle = 'rgba(60,50,20,.25)'; U.circ(c, r[0] + 4, r[1] + 6, R); c.fill(); c.fillStyle = r[3] > 2 ? '#e4572e' : '#33423a'; U.circ(c, r[0], r[1], R); c.fill();
      if (r[3] > 2) { c.strokeStyle = '#b23c1a'; c.lineWidth = 2.5; for (let k = 0; k < 8; k++) { c.beginPath(); c.moveTo(r[0], r[1]); c.lineTo(r[0] + Math.cos(k * 0.785) * R, r[1] + Math.sin(k * 0.785) * R); c.stroke(); } }
      c.fillStyle = '#ffd23f'; U.circ(c, r[0], r[1], R * 0.36); c.fill();
    }
  }
  const drapeau = (c, L, t) => { c.strokeStyle = '#fff6e2'; c.lineWidth = 5; c.beginPath(); c.moveTo(...L.h); c.lineTo(L.h[0], L.h[1] - 70); c.stroke(); c.fillStyle = '#e4572e'; c.beginPath(); c.moveTo(L.h[0] + 2, L.h[1] - 72); c.lineTo(L.h[0] + 42 + Math.sin(t * 4) * 4, L.h[1] - 58); c.lineTo(L.h[0] + 2, L.h[1] - 44); c.fill(); };
  GM.GOLF = { pres, carte, moyeu, bras, mob, decor, drapeau };
  GM.engine('golf', {
    create: (c, P) => new G(c, P), wide: true, lerp: ['p'], jump: 90, low: true, board: ['map'], hud: 'right', pad: [50, 220, 50, 20], cursor: 'crosshair',
    keysT: 'Pose le doigt sur ta balle, tire en arrière, relâche pour frapper',
    keys: 'Clique et tire en arrière depuis ta balle, relâche pour frapper',
    theme: { bg: '#f6e3c5', fg: '#33423a', ac: '#e4572e', panel: 'rgba(255,250,240,.94)', font: "'Patrick Hand',cursive", gfont: 'Patrick+Hand', rad: '18px 6px 18px 6px' },
    client(C) {
      let d0 = null, v = null;
      const mine = () => v && v.p.find((b) => b.i === C.me);
      const aim = () => { const [x, y] = C.world(C.mx, C.my), dx = d0[0] - x, dy = d0[1] - y; return { a: Math.atan2(dy, dx), p: Math.min(1, Math.hypot(dx, dy) / 260) }; };
      return {
        press(x, y) { const b = mine(); if (b && !b.d && !b.v) d0 = [x, y]; },
        release() { if (d0) { const s = aim(); if (s.p > 0.03) C.send({ t: 'tir', a: s.a, p: s.p }); } d0 = null; },
        draw(c, w, h, g) {
          v = g; const L = trous(C.cfg)[g.n] || HOLES[0];
          c.fillStyle = '#f6e3c5'; c.fillRect(0, 0, w, h); C.fit(c, W, H);
          decor(c, L, g.t);
          if (g.bo) { const [ic, , col] = BON[g.bo.k], y = g.bo.y + Math.sin(g.t * 3) * 4; c.fillStyle = 'rgba(30,50,20,.28)'; U.circ(c, g.bo.x + 4, g.bo.y + 12, 18); c.fill(); c.fillStyle = col; c.beginPath(); for (let k = 0; k < 16; k++) { const a = k * 0.3927 + g.t, r = k % 2 ? 18 : 25; c.lineTo(g.bo.x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); c.fillStyle = '#fff6e2'; U.circ(c, g.bo.x, y, 15); c.fill(); c.fillStyle = '#33423a'; c.font = '700 18px "Patrick Hand",cursive'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ic, g.bo.x, y + 1); }
          for (const b of g.p.slice().sort((x, y) => (x.i === C.me ? 1 : 0) - (y.i === C.me ? 1 : 0))) { const P = C.P[b.i]; if (b.d || P.out) continue; c.globalAlpha = (b.i === C.me ? 1 : 0.65) * (b.f ? 0.6 : 1); if (b.m) { c.strokeStyle = '#ff6b8b'; c.lineWidth = 3; U.circ(c, b.x, b.y, BR + 6); c.stroke(); } c.fillStyle = 'rgba(30,50,20,.35)'; U.circ(c, b.x + 3, b.y + 4, BR); c.fill(); c.fillStyle = P.color; U.circ(c, b.x, b.y, BR); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = b.i === C.me ? 3 : 1.5; c.stroke(); GM.Skins.chapeau(c, GM.Skins.de('golf', P), b.x, b.y, BR, P.color); c.globalAlpha = 1; }
          drapeau(c, L, g.t);
          const b = mine();
          if (b && !b.d && !b.v && !d0) { c.strokeStyle = '#fff'; c.lineWidth = 2; c.setLineDash([5, 5]); U.circ(c, b.x, b.y, 20 + Math.sin(g.t * 5) * 2); c.stroke(); c.setLineDash([]); }
          if (d0 && b) { const s = aim(); c.save(); c.translate(b.x, b.y); c.rotate(s.a); c.fillStyle = `hsl(${120 - s.p * 120},75%,45%)`; c.beginPath(); c.moveTo(16, -7); c.lineTo(30 + s.p * 190, 0); c.lineTo(16, 7); c.fill(); c.restore(); }
        },
      };
    },
  });
})();
