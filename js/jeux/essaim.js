/* Escadre Stellaire : vagues de vaisseaux ennemis. Coop, chacun pour soi, équipes, ou sans fin (améliorations entre les vagues, record gardé par le navigateur). Cinq niveaux, sept vaisseaux et trois boss. Habillage : bande dessinée, nébuleuse turquoise. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, K = GM.K, W = 1000, H = 640;
  /* Un vaisseau par type : r = taille touchée, hp = coques, pts = points, b = taille de l'explosion.
     fuite : ne coûte pas de vie s'il passe. boss : reste en haut de l'écran, jauge de vie, points à chaque tir reçu. */
  const TYPES = [
    { n: 'Canonnière', r: 20, hp: 1, pts: 10, b: 0 }, { n: 'Intercepteur', r: 20, hp: 1, pts: 15, b: 1 }, { n: 'Croiseur blindé', r: 34, hp: 3, pts: 50, b: 2 },
    { n: 'Frelon', r: 13, hp: 1, pts: 5, b: 0, fuite: 1 }, { n: 'Bombardier', r: 26, hp: 2, pts: 30, b: 1, fuite: 1 }, { n: 'Gardien', r: 27, hp: 3, pts: 40, b: 1 }, { n: 'Fendeur', r: 25, hp: 2, pts: 25, b: 1 },
    { n: 'Le Phare', r: 62, hp: 30, pts: 100, b: 6, boss: 1 }, { n: 'La Ruche', r: 62, hp: 34, pts: 100, b: 6, boss: 1 }, { n: 'Le Titan', r: 74, hp: 46, pts: 200, b: 7, boss: 1 },
  ];
  /* Niveaux. dur : durée d'une vague (s) ; app : apparitions ; v : vitesse ; tir : cadence et vitesse des tirs ; vie : vies en plus en coopération ;
     al : secondes d'alerte avant un laser ; types : [type, poids], débloqués au fil des vagues à partir du 3e ; boss : lesquels, un toutes les « tous » vagues et toujours à la dernière. */
  const NIVEAUX = {
    facile: { n: 'Facile', dur: 18, app: 0.7, v: 0.8, tir: 0.75, vie: 2, al: 2, hp: 1, types: [[0, 5], [1, 4], [2, 1], [3, 1]], boss: [], tous: 0 },
    normal: { n: 'Normal', dur: 22, app: 0.9, v: 1, tir: 1, vie: 1, al: 1.5, hp: 0.8, types: [[0, 5], [1, 5], [2, 1.2], [3, 1], [4, 1.5], [6, 1.5]], boss: [7], tous: 99 },
    difficile: { n: 'Difficile', dur: 25, app: 1.05, v: 1.08, tir: 1.12, vie: 0, al: 1.25, hp: 1, types: [[0, 4], [1, 5], [2, 1.5], [3, 1.2], [4, 1.8], [6, 1.8], [5, 1.5]], boss: [7, 8], tous: 2 },
    extreme: { n: 'Extrême', dur: 28, app: 1.25, v: 1.18, tir: 1.28, vie: 0, al: 1.05, hp: 1.2, types: [[0, 4], [1, 5], [2, 2], [3, 1.5], [4, 2], [6, 2], [5, 2]], boss: [7, 8, 9], tous: 2 },
    impossible: { n: 'Impossible', dur: 32, app: 1.55, v: 1.32, tir: 1.5, vie: 0, al: 0.9, hp: 1.4, types: [[0, 3], [1, 5], [2, 2.5], [3, 2], [4, 2.5], [6, 2.5], [5, 2.5]], boss: [7, 8, 9], tous: 1 },
  };
  /* Mode Sans fin : améliorations proposées entre deux vagues. max : nombre de fois où l'on peut la prendre. */
  const PLUS = {
    tirs: ['Chargeur', '+1 tir à la fois', 5, '#ffde59'], cadence: ['Cadence', 'Tirs 15 % plus rapprochés', 5, '#ff914d'], canon: ['Canon en plus', 'Un tir de plus côte à côte', 2, '#ff5d73'], degats: ['Obus lourds', '+1 dégât par tir', 3, '#d64fa6'],
    perce: ['Perforant', 'Traverse un ennemi de plus', 2, '#a88bff'], vitesse: ['Moteur', 'Vaisseau 12 % plus rapide', 4, '#4f9bff'], bouclier: ['Bouclier', 'Arrête un coup, rechargé à chaque vague', 3, '#7dfcff'], vie: ['Réparation', '+1 vie pour toute l’équipe', 99, '#4cc38a'],
  };
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.inf = c.mode === 'infini'; this.coop = c.mode === 'coop' || this.inf; this.ch = null; this.s = P.map((p, i) => ({ i, x: W * (i + 1) / (P.length + 1), y: H - 60, st: 0, inv: 2, cd: 0, a: {}, e: 0 })); this.sh = []; this.al = []; this.eb = []; this.lz = []; this.id = 0; this.life = 3 + P.length + this.N.vie; this.wave = 0; this.wt = 0; this.br = 1.5; this.nx = 0; this.nb = 0; }
    get N() { const n = NIVEAUX[this.cfg.niveau] || NIVEAUX.normal, w = this.wave; return this.inf ? Object.assign({}, n, { tir: n.tir * (1 + Math.min(w, 40) * 0.02), app: n.app * (1 + Math.max(0, w - 8) * 0.1) }) : n; } // jamais copié : la partie peut être figée puis reprise (js/etat.js)
    /** Dernière vague ; sans fin, il n'y en a pas. */
    get maxi() { return this.inf ? 5 + this.P.length + this.N.vie : 99; } // vies de l'équipe, au plus
    get fin() { return this.inf ? 1e9 : this.cfg.waves; }
    /** Ajoute un ennemi ; o complète ou remplace ses valeurs. */
    ne(k, o) { const T = TYPES[k], a = Object.assign({ i: ++this.id, k, x: U.rnd(50, W - 50), y: -30, hp: T.hp + (this.inf && k !== 3 ? Math.floor(this.wave / 8) + Math.max(0, Math.floor((this.wave - 12) / 1.5)) : 0), p: U.rnd(0, 6), t: U.rnd(1, 3) / this.N.tir, r: T.r }, o); a.m = a.hp; this.al.push(a); return a; }
    apparait() {
      const L = this.N.types, fin = this.inf ? 10 : this.cfg.waves, ok = L.slice(0, this.cfg.niveau === 'impossible' ? L.length : 3 + Math.round(Math.min(1, (this.wave - 1) / Math.max(1, fin - 1)) * (L.length - 3)));
      let r = Math.random() * ok.reduce((a, q) => a + q[1], 0), k = ok[0][0]; for (const q of ok) { r -= q[1]; if (r <= 0) { k = q[0]; break; } }
      if (k === 3) { const x = U.rnd(170, W - 170), n = U.int(4, 6), f = U.rnd(0, 6); for (let q = 0; q < n; q++) this.ne(3, { x, bx: x, y: -20 - q * 36, p: f - q * 0.3 }); } else if (k === 4) { const d = Math.random() < 0.5 ? 1 : -1; this.ne(4, { x: d > 0 ? -40 : W + 40, y: U.rnd(60, 170), d, t: 0.6 }); } else this.ne(k);
    }
    vague() {
      this.wave++; this.wt = this.inf ? Math.min(this.N.dur, 12 + this.wave) : this.N.dur; this.nx = 0; const N = this.N, der = this.wave >= this.fin, L = this.inf && !N.boss.length ? [7] : N.boss, b = [];
      if (this.inf) { if (this.wave % 5 === 0) for (let q = 0; q < Math.min(3, 1 + Math.floor(this.wave / 15)); q++) b.push(L[this.nb++ % L.length]); } else if (L.length && (der || (this.cfg.waves - this.wave) % N.tous === 0)) { b.push(der ? L[L.length - 1] : L[this.nb++ % L.length]); if (der && this.cfg.niveau === 'impossible') b.push(L[0]); }
      b.forEach((k, q) => this.ne(k, { x: W * (q + 1) / (b.length + 1), y: -90, t: 2.5 + q, n: q, fin: 75, hp: Math.round(TYPES[k].hp * N.hp * (this.inf ? 0.8 + this.wave * 0.05 + Math.max(0, this.wave - 14) * 0.15 : 1) * (0.5 + 0.5 * this.active().length)) }));
      this.say(`Vague ${this.wave}` + (b.length ? ` : ${b.map((k) => TYPES[k].n).join(' et ')} !` : ''));
    }
    /** Entre deux vagues, chacun choisit une amélioration parmi trois. g : court délai, pour ne pas choisir en tirant encore. */
    ouvre() {
      this.eb = []; this.sh = []; this.lz = []; const tire = (s) => { const l = U.shuffle(Object.keys(PLUS).filter((k) => (k === 'vie' ? this.life < this.maxi : (s.a[k] || 0) < PLUS[k][2]))).slice(0, 3); return l.length ? l : ['vie']; };
      const o = this.s.map(tire); this.ch = { t: 15, g: 0.7, o, s: o.map((l) => Math.min(1, l.length - 1)), f: this.s.map(() => 0), k: this.s.map((s) => this.P[s.i].k), d: this.s.map(() => U.rnd(1, 2.2)) };
    }
    prend(i, n) { const C = this.ch, k = C && C.o[i][n]; if (!k || C.f[i] || C.g > 0) return; C.s[i] = n; C.f[i] = 1; const a = this.s[i].a; a[k] = (a[k] || 0) + 1; if (k === 'vie') this.life = Math.min(this.maxi, this.life + 1); this.ev('pick'); }
    choix(dt) {
      const C = this.ch; C.t -= dt; C.g -= dt; this.info = `${this.N.n} · Améliorations · ${Math.max(0, Math.ceil(C.t))} s`;
      for (const { i } of this.s) { if (this.P[i].out || C.f[i]) continue; const n = C.o[i].length; if (this.bot(i)) { if ((C.d[i] -= dt) <= 0) this.prend(i, U.int(0, n - 1)); continue; } const k = this.P[i].k, neuf = k & ~C.k[i]; C.k[i] = k; if (neuf & K.L) C.s[i] = (C.s[i] + n - 1) % n; if (neuf & K.R) C.s[i] = (C.s[i] + 1) % n; if (neuf & K.F || C.t <= 0) this.prend(i, C.s[i]); }
      if (this.s.every(({ i }) => this.P[i].out || C.f[i])) { this.ch = null; this.br = 1.5; for (const s of this.s) { s.e = s.a.bouclier || 0; s.inv = Math.max(s.inv, 2); } }
    }
    input(i, a) { if (a.t === 'a' && this.ch && Number.isInteger(a.n)) this.prend(i, a.n); }
    tirer(x, y, an, v, k) { if (this.eb.length < 160) this.eb.push({ i: ++this.id, x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, k: k || 0 }); }
    /** Laser : v = 1 colonne centrée sur p, 0 bande horizontale ; l = demi-largeur ; w = alerte, d = durée du tir. */
    laser(a, v, p, l, w, d) { this.lz.push({ i: ++this.id, o: a.i, v, p, l, w: w * this.N.al, d: d || 0.9, y: v ? a.y : 0 }); }
    boss(a, T, dt) {
      const N = this.N, rage = a.hp < a.m / 2 ? 1.35 : 1, vise = this.lz.some((z) => z.o === a.i); a.fin -= dt;
      if (a.fin <= 0) { a.y -= 160 * dt; if (a.y < -100) { a.hp = 0; this.say(`${TYPES[a.k].n} s’enfuit…`); } return; }
      if (a.y < 108) { a.y += 80 * dt; return; } if (!vise) { a.q = (a.q || 0) + dt * N.v; a.x += Math.cos(a.q * 0.7) * 150 * N.v * dt; a.x = U.clamp(a.x, 110, W - 110); }
      if (a.t > 0 || vise) return; const c = U.pick(T), an = Math.atan2(c.y - a.y, c.x - a.x), tb = 230 * N.tir, n = a.n++;
      if (a.k === 7) { // Le Phare : colonnes, gros rayon sous lui, puis une moitié d'écran entière
        a.t = 2.6 / (N.tir * rage); const m = n % 4; if (m === 0) this.laser(a, 1, a.x, 85, 1); else if (m === 1) { const o = U.rnd(30, 170); for (let x = o; x < W; x += 230) this.laser(a, 1, x, 48, 1); } else if (m === 2) { for (const q of [-0.16, 0, 0.16]) this.tirer(a.x, a.y + 50, an + q, tb); a.t *= 0.6; } else this.laser(a, 1, c.x < W / 2 ? 230 : W - 230, 230, 1.8, 1.1);
      } else if (a.k === 8) { // La Ruche : éventails et nuées de frelons
        a.t = 1.7 / (N.tir * rage); if (n % 3 === 2 && this.al.length < 30) for (let q = 0; q < 4; q++) this.ne(3, { x: a.x, bx: U.clamp(a.x + (q - 1.5) * 70, 140, W - 140), y: a.y + 30 + q * 12, p: q }); else { const l = N.tir > 1.3 ? 3 : 2; for (let q = -l; q <= l; q++) this.tirer(a.x, a.y + 50, an + q * 0.2, tb); }
      } else { // Le Titan : couronnes, bande horizontale, rayon central
        a.t = 2 / (N.tir * rage); const m = n % 3; if (m === 0) { const l = Math.round(11 * N.tir), o = U.rnd(0, 0.2); for (let q = 0; q < l; q++) this.tirer(a.x, a.y + 40, 0.15 + o + q * 2.7 / l, tb * 0.85); } else if (m === 1) this.laser(a, 0, c.y < 460 ? 370 : 550, 90, 1.3, 1); else this.laser(a, 1, a.x, 110, 1.2, 1);
      }
      if (this.lz.some((z) => z.o === a.i)) this.ev('tick');
    }
    /** Touches d'un bot : éviter les lasers, puis les tirs, sinon se placer sous une cible et tirer. */
    robot(s) {
      const l = this.cfg.bot, amis = this.s.filter((q) => q !== s && !this.P[q.i].out), pr = (p) => Math.abs(p.x - s.x) - p.y * 0.5 + (p.b ? 400 : 0) + amis.filter((q) => Math.abs(q.x - p.x) < Math.abs(s.x - p.x)).length * (TYPES[p.k].boss ? 40 : 160), a = this.al.filter((p) => p.x > 0 && p.x < W).sort((p, q) => pr(p) - pr(q))[0]; let b = 0;
      const vu = this.lz.filter((z) => l || z.w < 0.5), z = vu.find((q) => q.v && Math.abs(q.p - s.x) < q.l + 30), y = vu.find((q) => !q.v), dest = a ? a.x : s.x;
      if (z) b = (z.p + z.l + 32 > W - 24 ? 0 : z.p - z.l - 32 < 24 ? 1 : s.x > z.p) ? K.R : K.L; else if (a && !vu.some((q) => q.v && Math.abs(q.p - (s.x + Math.sign(dest - s.x) * 14)) < q.l + 32)) b = U.bits((dest - s.x) / 30, 0);
      if (!z && l && s.inv <= 0) { // direction la plus sûre parmi trois, en suivant les tirs quelques dixièmes de seconde
        const veut = b & K.L ? -1 : b & K.R ? 1 : 0, L = this.eb.filter((e) => Math.abs(e.x - s.x) < 330 && Math.abs(e.y - s.y) < 330), choc = (m) => { for (let q = 0.05; q < (l > 1 ? 0.65 : 0.35); q += 0.05) { const X = U.clamp(s.x + m * 330 * q, 24, W - 24); if (L.some((e) => Math.hypot(e.x + e.vx * q - X, e.y + e.vy * q - s.y) < 25)) return q; } return 9; };
        let m = veut, best = choc(veut); if (best < 9) for (const q of [0, -1, 1]) { const f = choc(q); if (f > best) { best = f; m = q; } } b = m < 0 ? K.L : m > 0 ? K.R : 0;
      }
      if (y) { if (Math.abs(y.p - s.y) < y.l + 24) b |= y.p > 460 ? K.U : K.D; } else if (s.y < H - 66) b |= K.D;
      const mate = amis.some((q) => Math.abs(q.x - s.x) < 26 && q.y < s.y - 20); if (a && !a.b && Math.abs(a.x - s.x) < a.r + 12 && !mate && Math.random() < [0.05, 0.12, 0.3][l]) b |= K.F; return b;
    }
    step(dt) {
      if (this.ch) return this.choix(dt);
      if (this.br > 0) { this.br -= dt; if (this.br <= 0) this.vague(); } else {
        this.wt -= dt; this.nx -= dt; const gros = this.al.some((a) => TYPES[a.k].boss);
        if (this.wt > 0 && this.nx <= 0 && this.al.length < 70) { this.nx = U.rnd(0.7, 1.5) / (this.N.app * (gros ? 0.5 : 1) * (1 + this.wave * 0.13) * (0.7 + this.active().length * 0.18)); this.apparait(); }
        if (this.wt <= 0 && !this.al.length) { if (this.inf) return this.ouvre(); if (this.wave >= this.fin) return this.coop ? this.finish(`Flotte ennemie repoussée, ${this.sc.reduce((a, b) => a + b, 0)} points !`) : this.finish(); this.br = 2.5; }
      }
      this.info = `${this.N.n} · Vague ${Math.max(1, this.wave)}${this.inf ? '' : '/' + this.cfg.waves}` + (this.coop ? ` · ${this.life > 8 ? `♥ × ${this.life}` : '♥'.repeat(Math.max(0, this.life))}` : '');
      for (const s of this.s) {
        const P = this.P[s.i]; if (P.out) continue; s.st = Math.max(0, s.st - dt); s.inv = Math.max(0, s.inv - dt); s.cd -= dt; const b = this.bot(s.i) ? this.robot(s) : P.k;
        const [dx, dy] = U.dir(b), A = s.a, vm = 1 + 0.12 * (A.vitesse || 0), nc = 1 + (A.canon || 0); s.x = U.clamp(s.x + dx * 330 * vm * dt, 24, W - 24); s.y = U.clamp(s.y + dy * 260 * vm * dt, H * 0.45, H - 28);
        if (b & K.F && s.cd <= 0 && s.st <= 0 && this.sh.filter((q) => q.o === s.i).length <= (this.cfg.maxShots + (A.tirs || 0) - 1) * nc) { s.cd = 0.17 * Math.pow(0.85, A.cadence || 0); for (let q = 0; q < nc; q++) this.sh.push({ i: ++this.id, o: s.i, x: s.x + (q - (nc - 1) / 2) * 16, y: s.y - 24, d: 1 + (A.degats || 0), p: A.perce || 0 }); this.ev('shot', s.x, s.y); }
      }
      for (const q of this.sh) {
        q.y -= 620 * dt; for (const a of this.al.slice()) if (!q.z && a.hp > 0 && Math.hypot(a.x - q.x, a.y - q.y) < a.r + 5 && !(q.u && q.u.includes(a.i))) { if (a.b || !q.p) q.z = 1; else { q.p--; (q.u = q.u || []).push(a.i); } if (a.b) this.ev('tick', a.x, a.y); else this.touche(a, q.o, q.d); }
        for (const s of this.s) if (!q.z && s.i !== q.o && !this.P[s.i].out && Math.hypot(s.x - q.x, s.y - q.y) < 22) { q.z = 1; s.st = 2; this.ev('bad', s.x, s.y); }
      }
      this.sh = this.sh.filter((q) => !q.z && q.y > -20);
      const T = this.s.filter((s) => !this.P[s.i].out), N = this.N, v = N.v * (1 + Math.min(this.wave, this.inf ? 20 : 99) * 0.05);
      for (const a of this.al.slice()) {
        if (a.hp <= 0) continue; a.p += dt; const t = T.slice().sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0]; if (!t) break; a.t -= dt; const X = TYPES[a.k]; if (X.boss) { this.boss(a, T, dt); continue; }
        const d = Math.hypot(t.x - a.x, t.y - a.y) || 1;
        if (a.k === 0) { a.y += (a.y < 150 ? 85 : 7) * v * dt; a.x += Math.cos(a.p * 1.4) * 90 * dt; } else if (a.k === 3) { a.y += 125 * v * dt; a.x += (a.bx + Math.sin(a.p * 2.6) * 120 - a.x) * Math.min(1, dt * 6); } else if (a.k === 4) { a.x += a.d * 120 * v * dt; if (a.d * (a.x - W / 2) > W / 2 + 45) a.hp = 0; } else if (a.k === 6) { a.y += 62 * v * dt; a.x += Math.sin(a.p * 1.8) * 70 * dt; } else { const sp = (a.k === 1 ? 118 : 50) * v; a.x += (t.x - a.x) / d * sp * dt + Math.sin(a.p * 5) * 50 * dt; a.y += Math.max(0.35, (t.y - a.y) / d) * sp * dt; if (a.k === 5) a.b = a.p % 3.4 < 1.9 ? 1 : 0; }
        if (a.k !== 4) a.x = U.clamp(a.x, 20, W - 20);
        if (a.t <= 0 && a.y > 0) { if (a.k === 4) { a.t = 1.15 / N.tir; if (a.x > 20 && a.x < W - 20) this.tirer(a.x, a.y + 16, Math.PI / 2, 190 * N.tir, 1); } else if (a.k === 0 || a.k === 2 || a.k === 5) { a.t = U.rnd(1.6, 3.2) / (N.tir * (1 + this.wave * 0.05)); this.tirer(a.x, a.y, Math.atan2(t.y - a.y, t.x - a.x), 240 * N.tir); } }
        for (const s of T) if (a.hp > 0 && Math.hypot(s.x - a.x, s.y - a.y) < a.r + 14) { this.hurt(s); a.hp = a.k === 2 || a.k === 5 ? a.hp - 1 : 0; a.y -= 60; }
        if (a.y > H + 20) { a.hp = 0; if (this.coop && !X.fuite) { this.life--; this.ev('bad', a.x, H); } }
      }
      this.al = this.al.filter((a) => a.hp > 0);
      for (const z of this.lz) { if (!this.al.some((a) => a.i === z.o)) { z.d = 0; continue; } if (z.w > 0) { z.w -= dt; if (z.w <= 0) this.ev('boom', z.v ? z.p : W / 2, z.v ? H + 60 : z.p, -1); continue; } z.d -= dt; for (const s of T) if (Math.abs((z.v ? s.x : s.y) - z.p) < z.l + 8) this.hurt(s); } this.lz = this.lz.filter((z) => z.d > 0);
      for (const e of this.eb) { e.x += e.vx * dt; e.y += e.vy * dt; for (const s of T) if (!e.z && Math.hypot(s.x - e.x, s.y - e.y) < 18) { e.z = 1; this.hurt(s); } } this.eb = this.eb.filter((e) => !e.z && e.y < H + 20 && e.x > -20 && e.x < W + 20 && e.y > -40);
      if (this.coop && this.life <= 0) this.finish(this.inf ? `Vague ${this.wave} atteinte, ${this.sc.reduce((a, b) => a + b, 0)} points` : `La flotte ennemie passe à la vague ${this.wave}…`);
    }
    /** Un tir du joueur o atteint l'ennemi a. */
    touche(a, o, d) {
      const X = TYPES[a.k]; a.hp -= d || 1; if (X.boss) this.sc[o] += 3; if (a.hp > 0) return this.ev('hit', a.x, a.y);
      this.sc[o] += X.pts; this.ev('boom', a.x, a.y, X.b); if (a.k === 6) for (const q of [-1, 0, 1]) this.ne(3, { x: a.x, bx: U.clamp(a.x + q * 90, 130, W - 130), y: a.y + (q ? 0 : 22), p: q });
      if (X.boss) { this.say(`${X.n} est détruit !` + (this.coop && this.life < this.maxi ? ' Une vie gagnée' : '')); if (this.coop && this.life < this.maxi) this.life++; }
    }
    hurt(s) { if (s.inv > 0) return; if (s.e > 0) { s.e--; s.inv = 1.5; return this.ev('hit', s.x, s.y); } s.inv = 2.5; this.ev('bad', s.x, s.y); if (this.coop) this.life--; else this.sc[s.i] = Math.max(0, this.sc[s.i] - 20); }
    view() { const f = (o) => ({ i: o.i, x: U.r1(o.x), y: U.r1(o.y) }), C = this.ch; return { w: this.wave, ch: C ? { t: Math.max(0, Math.ceil(C.t)), o: C.o, s: C.s, f: C.f, a: this.s.map((s) => s.a) } : 0, p: this.s.map((s) => Object.assign(f(s), { s: U.r1(s.st), v: s.inv > 0 ? 1 : 0 }, s.e > 0 && { e: s.e })), s: this.sh.map((q) => Object.assign(f(q), { o: q.o })), e: this.al.map((a) => Object.assign(f(a), { k: a.k, h: a.hp }, a.m > 1 && { m: a.m }, a.b && { b: 1 }, a.d && { d: a.d })), t: this.eb.map((e) => (e.k ? Object.assign(f(e), { k: e.k }) : f(e))), z: this.lz.map((z) => ({ i: z.i, v: z.v, p: U.r1(z.p), l: z.l, y: U.r1(z.y), w: U.r2(Math.max(0, z.w)) })) }; }
  }
  GM.engine('essaim', {
    create: (c, P) => new G(c, P), lerp: ['p', 's', 'e', 't'], hud: 'top', pads: 'UDLRF', tlabel: { F: 'Feu' }, wide: true, pad: [66, 10, 46, 10],
    keys: '{MOVE} : voler. {F} : tirer. Toucher un autre joueur bloque ses tirs 2 s',
    theme: { bg: '#062f3a', fg: '#fff', ac: '#ffde59', panel: '#0b4a59', font: "'Bangers',cursive", gfont: 'Bangers', rad: '6px' },
    client(C) {
      let t = 0, ex = [], zones = [], note = false; const infini = C.cfg.mode === 'infini', CLE = 'mg-essaim-record';
      /** Record de ce navigateur, par difficulté : [vague, points]. */
      const lire = () => { try { const r = JSON.parse(localStorage.getItem(CLE) || '{}'); return r && typeof r === 'object' ? r : {}; } catch (e) { return {}; } }, rec = () => { const r = lire()[C.cfg.niveau]; return Array.isArray(r) && r.every(Number.isFinite) ? r : [0, 0]; }; let R = infini ? rec() : null;
      const garder = (g, s) => { note = true; const p = s.sc.reduce((a, b) => a + b, 0); if (C.me < 0 || g.w < R[0] || (g.w === R[0] && p <= R[1])) return; const r = lire(); r[C.cfg.niveau] = R = [g.w, p]; try { localStorage.setItem(CLE, JSON.stringify(r)); } catch (e) { /* stockage refusé */ } GM.Arcade.toast(`Nouveau record : vague ${g.w}, ${p} points !`); };
      /** Cartes d'amélioration : les miennes en grand, ou celles de tous sur un écran de salon. */
      const cartes = (c, ch) => {
        zones = []; c.fillStyle = 'rgba(4,20,26,.78)'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.fillStyle = '#ffde59'; c.font = '44px Bangers,cursive'; c.fillText(`VAGUE ${C.v.w} REPOUSSÉE ! CHOISIS UNE AMÉLIORATION · ${ch.t}`, W / 2, 62, W - 60);
        const L = C.me >= 0 && !C.P[C.me].out ? [C.me] : C.P.map((_, i) => i).filter((i) => !C.P[i].out), ht = (H - 110) / L.length, z = Math.min(1, ht / 400);
        L.forEach((i, r) => { c.save(); c.translate(W / 2, 90 + ht * (r + 0.5)); c.scale(z, z); if (L.length > 1) { c.fillStyle = C.P[i].color; c.font = '40px Bangers,cursive'; c.textAlign = 'right'; c.fillText(C.P[i].name, -470, 14, 300); }
          ch.o[i].forEach((k, n) => { const [nom, txt, max, col] = PLUS[k], x = -460 + n * 310, on = ch.s[i] === n, pris = ch.f[i] && on, niv = (ch.a[i][k] || 0) - (pris ? 1 : 0); c.globalAlpha = ch.f[i] && !on ? 0.35 : 1; c.fillStyle = on ? '#0b4a59' : '#0a2f3a'; U.rr(c, x, -170, 300, 330, 18); c.fill(); c.strokeStyle = pris ? '#c9ff4d' : on ? '#ffde59' : '#04141a'; c.lineWidth = on ? 9 : 5; c.stroke(); c.textAlign = 'center'; c.fillStyle = col; U.circ(c, x + 150, -95, 44); c.fill(); O(c, 5); c.fillStyle = '#04141a'; c.font = '46px Bangers,cursive'; c.fillText(pris ? '✓' : '+', x + 150, -79); c.fillStyle = '#fff'; c.font = '38px Bangers,cursive'; c.fillText(nom, x + 150, 5, 280); c.font = '25px Bangers,cursive'; c.fillStyle = '#c9f3ff'; let l = '', y = 45; for (const m of txt.split(' ')) { if (c.measureText(l + m).width > 260) { c.fillText(l, x + 150, y); l = ''; y += 30; } l += m + ' '; } c.fillText(l, x + 150, y); if (max < 99) { c.fillStyle = '#ffde59'; c.font = '22px Bangers,cursive'; c.fillText(`Niveau ${niv} → ${niv + 1} sur ${max}`, x + 150, 138); } if (i === C.me) zones.push([W / 2 + x * z, 90 + ht * (r + 0.5) - 170 * z, 300 * z, 330 * z, n]); }); c.restore(); });
        c.globalAlpha = 1; if (C.me >= 0 && ch.f[C.me]) { c.fillStyle = '#c9ff4d'; c.textAlign = 'center'; c.font = '26px Bangers,cursive'; c.fillText('On attend les autres…', W / 2, H - 16); }
      }; const st = Array.from({ length: 110 }, (_, i) => [Math.random() * W, Math.random() * H, 20 + i % 4 * 45, 1 + i % 4 * 0.8]); const O = (c, l = 3) => { c.strokeStyle = '#04141a'; c.lineWidth = l; c.stroke(); };
      const rond = (c, x, y, r, col, l) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); O(c, l); };
      /** Zone d'alerte hachurée qui clignote, puis le rayon. */
      const laser = (c, z) => {
        const x = z.v ? z.p - z.l : 0, y = z.v ? z.y : z.p - z.l, L = z.v ? z.l * 2 : W, A = z.v ? H - z.y : z.l * 2; c.save(); c.beginPath(); c.rect(x, y, L, A); c.clip();
        if (z.w > 0) { c.fillStyle = `rgba(255,60,90,${0.14 + (t * (z.w < 0.5 ? 9 : 4) % 1 < 0.5 ? 0.12 : 0)})`; c.fillRect(x, y, L, A); c.strokeStyle = 'rgba(255,120,140,.4)'; c.lineWidth = 5; c.beginPath(); for (let q = x - A; q < x + L; q += 34) { c.moveTo(q, y + A); c.lineTo(q + A, y); } c.stroke(); c.strokeStyle = '#ff5d73'; c.lineWidth = 6; c.strokeRect(x, y, L, A); } else {
          const f = Math.sin(t * 50) * 0.04; for (const [q, col] of [[1, '#ff2f55'], [0.78 + f, '#ff8a9b'], [0.5 + f, '#fff']]) { c.fillStyle = col; if (z.v) c.fillRect(z.p - z.l * q, y, z.l * 2 * q, A); else c.fillRect(0, z.p - z.l * q, W, z.l * 2 * q); }
        }
        c.restore();
      };
      /* Un dessin par type, tourné vers le bas ; fl = flamme, pl = plaque de coque. */
      const mir = (P) => P.map(([x, y]) => [-x, y]), deux = (pl, col, P, l) => { pl(col, P, l); pl(col, mir(P), l); };
      const nefs = {
        3(c, a, fl, pl) { fl(0, -9, 9); deux(pl, '#e8fbff', [[3, -6], [17, -13], [14, 2], [4, 4]], 2); pl('#ffd23f', [[-6, -9], [6, -9], [7, 3], [0, 15], [-7, 3]], 2.5); c.fillStyle = '#04141a'; c.fillRect(-6, -4, 12, 3); c.fillRect(-6, 2, 12, 3); },
        4(c, a, fl, pl) { c.save(); c.rotate(a.d > 0 ? -Math.PI / 2 : Math.PI / 2); fl(-9, -20, 13); fl(9, -20, 13); c.restore(); if (a.d < 0) c.scale(-1, 1); pl('#1f8f7a', [[-24, -8], [-30, -22], [-18, -20], [-10, -10]]); pl('#2fc2a3', [[-26, -9], [14, -12], [31, 0], [14, 12], [-26, 9]]); pl('#156b5b', [[-16, 6], [10, 6], [6, 18], [-12, 18]], 2.5); c.fillStyle = '#dff6ff'; c.beginPath(); c.ellipse(16, -2, 7, 5, 0, 0, 7); c.fill(); O(c, 2); },
        5(c, a, fl, pl) { fl(-8, -20, 10); fl(8, -20, 10); deux(pl, '#2b5fb0', [[10, -14], [26, -6], [24, 14], [12, 10]]); rond(c, 0, 0, 18, '#4f9bff'); rond(c, 0, 2, 8, a.b ? '#7dfcff' : '#ff5d73', 2.5); if (a.b) { c.fillStyle = 'rgba(125,252,255,.22)'; c.strokeStyle = '#7dfcff'; c.lineWidth = 4; c.beginPath(); for (let q = 0; q < 6; q++) c.lineTo(Math.cos(q * 1.0472) * 36, Math.sin(q * 1.0472) * 36); c.closePath(); c.fill(); c.stroke(); } },
        6(c, a, fl, pl) { fl(-11, -14, 9); fl(11, -14, 9); rond(c, -12, -4, 13, '#d64fa6'); rond(c, 12, -4, 13, '#d64fa6'); rond(c, 0, 10, 13, '#ff8fd0'); pl('#7a1f5c', [[0, -14], [6, 0], [0, 5], [-6, 0]], 2.5); for (const [x, y] of [[-12, -4], [12, -4], [0, 12]]) rond(c, x, y, 4, '#ffd23f', 2); },
        7(c, a, fl, pl) { for (const x of [-34, 0, 34]) fl(x, -44, 20); deux(pl, '#12566b', [[34, -30], [84, -14], [74, 26], [58, 40], [38, 22]]); deux(pl, '#ff5d73', [[62, 26], [74, 24], [68, 48], [60, 48]], 2.5); pl('#1b7f96', [[-34, -46], [34, -46], [54, -6], [32, 46], [-32, 46], [-54, -6]], 4); rond(c, 0, 6, 29, '#0a2a35', 4); rond(c, 0, 6, 21 + Math.sin(t * 6) * 1.5, '#ff2f55'); rond(c, 0, 6, 10, '#ffd7dd', 2); c.fillStyle = '#7dfcff'; for (const x of [-22, -7, 8]) c.fillRect(x, -38, 13, 6); },
        8(c, a, fl, pl) { fl(-26, -48, 18); fl(26, -48, 18); const h = (x, y, r, col) => pl(col, [0, 1, 2, 3, 4, 5].map((q) => [x + Math.cos(q * 1.0472) * r, y + Math.sin(q * 1.0472) * r]), 3.5); for (const [x, y] of [[-39, -23], [39, -23], [-39, 23], [39, 23], [0, -45], [0, 45]]) h(x, y, 27, '#e08a1e'); h(0, 0, 29, '#ffc145'); for (const [x, y] of [[-39, -23], [39, -23], [-39, 23], [39, 23], [0, 45]]) h(x, y, 14, '#4a2608'); h(0, 0, 15 + Math.sin(t * 5) * 2, '#c9ff4d'); },
        9(c, a, fl, pl) { for (const x of [-46, -16, 16, 46]) fl(x, -50, 24); deux(pl, '#4a1530', [[30, -40], [70, -58], [100, -10], [88, 44], [72, 14], [40, 34]], 4); deux(pl, '#ffb648', [[76, 6], [92, 6], [88, 58], [80, 58]]); pl('#8c1f3f', [[-44, -52], [44, -52], [56, 0], [26, 60], [-26, 60], [-56, 0]], 4); pl('#c92f49', [[-24, -44], [24, -44], [30, 4], [14, 44], [-14, 44], [-30, 4]], 3.5); deux(pl, '#ffde59', [[8, -12], [26, -20], [22, -4], [10, -2]], 2.5); rond(c, 0, 26, 12, '#04141a'); rond(c, 0, 26, 7 + Math.sin(t * 8), '#ff8a3c', 2); },
      };
      return {
        press(x, y) { const z = C.v && C.v.ch && zones.find((q) => x > q[0] && x < q[0] + q[2] && y > q[1] && y < q[1] + q[3]); if (z) C.send({ t: 'a', n: z[4] }); },
        fx(e) { if (e.s === 'boom' && e.d !== -1) ex.push([e.x, e.y, 0.45, 30 + (e.d || 0) * 14]); },
        draw(c, w, h, g, dt, s0) {
          t += dt; if (infini && !note && s0 && s0.ov) garder(g, s0); c.fillStyle = '#04222b'; c.fillRect(0, 0, w, h); C.fit(c, W, H); c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0a5a6b'); gr.addColorStop(0.6, '#0b3a5c'); gr.addColorStop(1, '#1a2350'); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(120,240,220,.09)'; for (let i = 0; i < 6; i++) { U.circ(c, (i * 211) % W, (t * 12 + i * 170) % (H + 300) - 150, 110 + i * 14); c.fill(); } c.fillStyle = '#fff'; for (const s of st) { s[1] += s[2] * dt; if (s[1] > H) { s[1] = 0; s[0] = Math.random() * W; } c.globalAlpha = 0.3 + s[3] * 0.18; c.fillRect(s[0], s[1], s[3], s[3] * 2.5); } c.globalAlpha = 1;
          for (const q of g.s) { c.fillStyle = C.col(q.o); U.rr(c, q.x - 3.5, q.y - 12, 7, 22, 3); c.fill(); O(c, 2); }
          for (const z of g.z || []) laser(c, z);
          for (const e of g.t) { if (e.k) { c.fillStyle = '#2b3a44'; c.beginPath(); c.ellipse(e.x, e.y, 7, 11, 0, 0, 7); c.fill(); O(c, 2.5); c.fillStyle = '#ff5d73'; c.fillRect(e.x - 7, e.y - 3, 14, 5); c.fillStyle = '#2b3a44'; c.fillRect(e.x - 7, e.y - 16, 14, 4); continue; } c.fillStyle = '#c9ff4d'; c.beginPath(); c.arc(e.x, e.y, 7, 0, 7); c.fill(); O(c, 2.5); }
          for (const a of g.e) {
            c.save(); c.translate(a.x, a.y); const f = Math.sin(t * 40 + a.i) * 5, fl = (x, y, l) => { c.fillStyle = '#ffb347'; c.beginPath(); c.moveTo(x - 5, y); c.lineTo(x, y - l - f); c.lineTo(x + 5, y); c.fill(); }, pl = (col, P, l) => { c.fillStyle = col; c.beginPath(); P.forEach((p, k) => (k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); O(c, l); };
            if (a.k === 0) { // canonnière : deux nacelles et un cockpit
              fl(-15, -14, 12); fl(15, -14, 12); pl('#6a4bc4', [[-22, -14], [-9, -14], [-8, 12], [-14, 20], [-21, 12]]); pl('#6a4bc4', [[22, -14], [9, -14], [8, 12], [14, 20], [21, 12]]); pl('#a88bff', [[-9, -12], [9, -12], [11, 8], [5, 19], [-5, 19], [-11, 8]]); c.fillStyle = '#dff6ff'; c.beginPath(); c.ellipse(0, 6, 5.5, 8, 0, 0, 7); c.fill(); O(c, 2); c.fillStyle = '#c9ff4d'; c.fillRect(-17, 14, 4, 9); c.fillRect(13, 14, 4, 9);
            } else if (a.k === 1) { // intercepteur : aile delta
              fl(0, -16, 18); pl('#c92f49', [[0, 24], [-24, -13], [-10, -9], [0, -16], [10, -9], [24, -13]]); pl('#ff7d90', [[0, 24], [-7, -8], [0, -14], [7, -8]], 2); c.fillStyle = '#fff'; c.fillRect(-19, -10, 8, 3); c.fillRect(11, -10, 8, 3); c.fillStyle = '#10222b'; c.beginPath(); c.ellipse(0, 6, 3, 6, 0, 0, 7); c.fill();
            } else if (a.k > 2) nefs[a.k](c, a, fl, pl); else { // croiseur blindé
              c.scale(1.7, 1.7); for (const x of [-13, 0, 13]) fl(x, -17, 9); pl('#d97a1e', [[-19, -17], [19, -17], [24, 0], [16, 17], [-16, 17], [-24, 0]]); pl('#ffb648', [[-10, -13], [10, -13], [13, 2], [7, 20], [-7, 20], [-13, 2]], 2.5); c.fillStyle = '#7a3f0a'; c.fillRect(-20, -3, 7, 5); c.fillRect(13, -3, 7, 5); c.fillStyle = '#c9f3ff'; for (const x of [-5, 0, 5]) c.fillRect(x - 1.7, 6, 3.4, 5); pl('#8a4a10', [[-4, 18], [4, 18], [3, 25], [-3, 25]], 2);
            }
            c.restore(); if (a.k > 6) { c.fillStyle = '#04141a'; c.fillRect(a.x - 92, 8, 184, 14); c.fillStyle = a.h < a.m / 2 ? '#ff5d73' : '#ffde59'; c.fillRect(a.x - 89, 11, 178 * a.h / a.m, 8); } else if (a.k === 2 || a.k === 5) { c.fillStyle = '#04141a'; c.fillRect(a.x - 26, a.y - 48, 52, 8); c.fillStyle = '#ffde59'; c.fillRect(a.x - 24, a.y - 46, 48 * a.h / a.m, 4); }
          }
          for (const s of g.p) { const P = C.P[s.i]; if (P.out || (s.v && t * 10 % 2 < 0.8)) continue; c.save(); c.translate(s.x, s.y); c.fillStyle = '#ffde59'; c.beginPath(); c.moveTo(-7, 16); c.lineTo(0, 28 + Math.sin(t * 40) * 6); c.lineTo(7, 16); c.fill(); GM.Skins.vaisseau(c, GM.Skins.de('nefs', P), s.s ? '#7c8a91' : C.col(s.i)); if (s.e) { c.strokeStyle = '#7dfcff'; c.lineWidth = 1.5 + s.e * 1.5; c.beginPath(); c.arc(0, 0, 31, 0, 7); c.stroke(); } if (s.i === C.me) { c.fillStyle = '#ffde59'; c.beginPath(); c.moveTo(-6, 34); c.lineTo(6, 34); c.lineTo(0, 27); c.fill(); } if (s.s) { c.font = '18px Bangers,cursive'; c.textAlign = 'center'; c.fillStyle = '#ffde59'; c.fillText(`BLOQUÉ ${Math.ceil(s.s)}`, 0, -32); } c.restore(); }
          ex = ex.filter((e) => (e[2] -= dt) > 0); for (const e of ex) { const k = 1 - e[2] / 0.45, r = e[3] * (0.4 + k); c.save(); c.translate(e[0], e[1]); c.globalAlpha = 1 - k * k; c.fillStyle = '#ffde59'; c.beginPath(); for (let i = 0; i < 20; i++) { const q = i % 2 ? r * 0.55 : r; c.lineTo(Math.cos(i * 0.314) * q, Math.sin(i * 0.314) * q); } c.closePath(); c.fill(); O(c); if (e[3] > 40) { c.fillStyle = '#ff5d73'; c.font = '28px Bangers,cursive'; c.textAlign = 'center'; c.fillText('BOUM !', 0, 9); } c.restore(); }
          if (infini && R[0]) { c.font = '20px Bangers,cursive'; c.textAlign = 'left'; c.fillStyle = g.w > R[0] ? '#c9ff4d' : 'rgba(255,255,255,.7)'; c.fillText(g.w > R[0] ? 'Nouveau record !' : `Record : vague ${R[0]}`, 14, H - 14); }
          if (g.ch) cartes(c, g.ch);
          c.restore(); c.strokeStyle = '#fff'; c.lineWidth = 5; c.strokeRect(0, 0, W, H);
        },
      };
    },
  });
})();
