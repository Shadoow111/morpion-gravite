/* Cuisine en Folie : une brigade enchaîne les services dans des cuisines de plus en plus piégées. Salles : cuisine-niveaux.js. Habillage : cantine pastel vue de dessus. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U;
  // aliments : nom, préparation (D découpe, F cuisson, rien : prêt tel quel)
  const INGR = { t: ['tomate', 'D'], s: ['salade', 'D'], f: ['fromage', 'D'], v: ['steak', 'F'], p: ['pain'], r: ['riz', 'F'], n: ['saumon', 'D'], w: ['wasabi'], g: ['galette'], e: ['spaghetti', 'F'], k: ['patate', 'F'], z: ['pâte', 'F'], h: ['champignon', 'D'], c: ['crêpe', 'F'], i: ['fraise', 'D'], y: ['banane', 'D'], j: ['chocolat'] };
  const W = 13, H = 8, ING = Object.keys(INGR).join(''), CRU = {}; for (const k in INGR) if (INGR[k][1]) CRU[k] = INGR[k][1];
  const PLATS = [['Salade fraîche', ['s', 't'], 20], ['Tartine tomate', ['p', 't'], 20], ['Burger', ['p', 'v'], 25], ['Burger complet', ['p', 'v', 's', 't'], 45], ['Salade au fromage', ['s', 't', 'f'], 32], ['Cheeseburger', ['p', 'v', 'f'], 38], ['Burger royal', ['p', 'v', 's', 't', 'f'], 60],
    ['Sushi saumon', ['r', 'n'], 28], ['Sushi au wasabi', ['r', 'n', 'w'], 38], ['Sashimi', ['n', 'w'], 22], ['Tacos au bœuf', ['g', 'v'], 26], ['Tacos complet', ['g', 'v', 's', 't'], 46], ['Quesadilla', ['g', 'f'], 22], ['Spaghetti tomate', ['e', 't'], 28], ['Spaghetti gratinés', ['e', 'f'], 28], ['Bolognaise', ['e', 'v', 't'], 42], ['Raclette', ['k', 'f'], 28], ['Patate forestière', ['k', 'h'], 28], ['Assiette du chalet', ['k', 'f', 'h', 's'], 50],
    ['Margherita', ['z', 't', 'f'], 40], ['Pizza forestière', ['z', 'f', 'h'], 40], ['Pizza complète', ['z', 't', 'f', 'h'], 52], ['Crêpe au chocolat', ['c', 'j'], 24], ['Crêpe aux fraises', ['c', 'i'], 28], ['Banane chocolat', ['c', 'y', 'j'], 40], ['Crêpe folle', ['c', 'i', 'y', 'j'], 52], ['Bento saumon', ['r', 'n', 's'], 40], ['Riz champignons', ['r', 'h'], 28], ['Grand bento', ['r', 'n', 'h', 'w'], 54], ['Salade du chalet', ['s', 'f'], 22], ['Tomate fromage', ['t', 'f'], 22]];
  const TAPIS = { 1: [0, -1], 2: [1, 0], 3: [0, 1], 4: [-1, 0] }, ROULE = { '↑': [0, -1], '→': [1, 0], '↓': [0, 1], '←': [-1, 0] }, SOL = '.:*~=#↑→↓←', V4 = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  const CYCLE = 11, OUVERT = 6.4; // ponts : secondes d'un cycle, dont secondes d'ouverture (les deux se chevauchent un peu)
  /** Salle prête à jouer. ouvre : les portes « o » deviennent du sol au lieu d'un comptoir. */
  function salle(n, ouvre) {
    const N = GM.CUISINES[n], g = N.plan.map((l) => [...l].map((c) => (c === 'o' ? (ouvre ? '.' : 'C') : c))), meubles = [], comp = new Array(W * H).fill(-1); let nc = 0;
    const ch = (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? g[y][x] : ''), sol = (x, y) => { const c = ch(x, y); return !!c && SOL.includes(c); }, sec = (x, y) => sol(x, y) && ch(x, y) !== '~';
    g.forEach((l, y) => l.forEach((c, x) => { if (!SOL.includes(c)) meubles.push({ x, y, ch: c, k: x + y * W }); }));
    for (let k = 0; k < W * H; k++) if (sec(k % W, (k / W) | 0) && comp[k] < 0) { const q = [k]; comp[k] = nc; for (let i = 0; i < q.length; i++) for (const [a, b] of V4) { const x = q[i] % W + a, y = ((q[i] / W) | 0) + b, z = x + y * W; if (sec(x, y) && comp[z] < 0) { comp[z] = nc; q.push(z); } } nc++; }
    for (const m of meubles) { m.acces = V4.map(([a, b]) => [m.x + a, m.y + b]).filter(([x, y]) => sec(x, y) && !'=#'.includes(ch(x, y))); m.zones = [...new Set(m.acces.map(([x, y]) => comp[x + y * W]))]; const t = TAPIS[m.ch]; if (t) m.suite = m.k + t[0] + t[1] * W; }
    return { N, g, ch, sol, sec, meubles, par: new Map(meubles.map((m) => [m.k, m])), comp, nc };
  }
  const pontOuvert = (c, t) => { const u = (t + (c === '#' ? CYCLE / 2 : 0)) % CYCLE; return u < OUVERT ? OUVERT - u : 0; }; // secondes restantes, 0 s'il est retiré
  /* Un objet : { t: ingrédient, pret: 0|1, brule, q: avancement } ou { plat: [ingrédients] } */
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.max = GM.CUISINES.length; this.n0 = U.clamp(Math.min(c.depart, this.max) - 1, 0, this.max - 1); this.nb = Math.min(c.niveaux, this.max - this.n0); this.etoiles = []; this.cuisine(0); }
    /** Installe la brigade dans la salle suivante. */
    cuisine(k) {
      this.k = k; this.n = this.n0 + k; this.ph = 'avant'; this.tm = 7.5; this.tn = 0; this.on = {}; this.cmd = []; this.num = 0; this.att = 0.6; this.ratees = 0; this.servies = 0; this.pts = 0; this.gens = []; this.passe = 1; this.S = salle(this.n, false);
      const l = this.active(); this.ouvre = this.S.nc > 1 && l.length < this.S.nc; if (this.ouvre) this.S = salle(this.n, true);
      const libres = Array.from({ length: this.S.nc }, () => []); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (this.S.sec(x, y) && !'=#:'.includes(this.S.ch(x, y))) libres[this.S.comp[x + y * W]].push([x, y]);
      const zone = l.length ? U.shuffle(l.map((_, i) => i % this.S.nc)) : []; const rang = libres.map(() => 0), tot = libres.map((_, z) => zone.filter((q) => q === z).length);
      this.s = this.P.map((p, i) => { const z = zone[l.indexOf(i)] || 0, a = libres[z], [x, y] = a[Math.floor((rang[z]++ + 0.5) * a.length / Math.max(1, tot[z])) % a.length]; return { i, x: x + 0.5, y: y + 0.5, x0: x + 0.5, y0: y + 0.5, dx: 0, dy: 1, vx: 0, vy: 0, h: null, cd: 0, re: 0, eau: 0, bl: 0, fan: 0 }; });
      // chaque cuistot robot a son coin de comptoir, de son côté de la cuisine
      const coins = libres.map((_, z) => U.shuffle(this.S.meubles.filter((m) => m.ch === 'C' && m.zones.includes(z)))); const pris = libres.map(() => 0);
      for (const s of this.s) { const z = this.S.comp[Math.floor(s.x) + Math.floor(s.y) * W], c = coins[z]; s.coin = c[pris[z]++ % c.length].k; }
      const d = this.cfg.duration / (this.cfg.rythme * this.S.N.rythme), moy = this.S.N.plats.reduce((a, p) => a + PLATS[p][2] + 6, 0) / this.S.N.plats.length, e = Math.min(1, 0.4 + 0.2 * l.length); this.buts = [0.4, 0.7, 1].map((q) => Math.max(20, Math.round(d * moy * e * q / 10) * 10));
    }
    commande() { const l = this.S.N.plats, n = this.tn < 25 ? l[U.int(0, Math.min(1, l.length - 1))] : U.pick(l), T = this.cfg.patience * this.S.N.patience; this.cmd.push({ id: ++this.num, p: n, t: T, T }); }
    bon(plat, p) { const l = PLATS[p][1]; return plat.length === l.length && l.every((x) => plat.includes(x)); }
    utile(o) { return !!(o && o.t && !o.brule && (o.pret || !CRU[o.t])); }
    /** Le geste unique : prendre, poser, assembler, servir ou jeter, selon ce qu'on a en main et ce qu'on vise. */
    agir(s, m) {
      if (!m) return; const h = s.h, o = this.on[m.k], ch = m.ch;
      if (ING.includes(ch)) { if (!h) { s.h = { t: ch, pret: 0, q: 0 }; this.ev('pop'); } return; }
      if (ch === 'a') { if (!h) { s.h = { plat: [] }; this.ev('tock'); } else if (h.plat && !h.plat.length) s.h = null; return; }
      if (ch === 'X') { if (h) { s.h = h.plat && h.plat.length ? { plat: [] } : null; this.ev('bad'); } return; }
      if (ch === 'L') {
        if (!h || !h.plat) return; const c = this.cmd.find((x) => this.bon(h.plat, x.p)); if (!c) return this.say('Personne n’a commandé ça !');
        const pts = PLATS[c.p][2] + Math.round(10 * c.t / c.T), e = this.note(); this.sc[s.i] += pts; this.pts += pts; this.servies++; this.cmd.splice(this.cmd.indexOf(c), 1); s.h = null; this.ev('win'); this.say(`${this.P[s.i].name} sert : ${PLATS[c.p][0]} (+${pts})`); if (this.note() > e) this.say(`${'★'.repeat(this.note())} étoile gagnée !`); return;
      }
      if (h && !o) { if ((ch === 'D' && !(h.t && CRU[h.t] === 'D' && !h.pret)) || (ch === 'F' && !(h.t && CRU[h.t] === 'F' && !h.pret))) return; h.av = 0; this.on[m.k] = h; s.h = null; this.ev('tick'); return; }
      if (!h && o) { s.h = o; delete this.on[m.k]; this.ev('tick'); return; }
      if (h && o && h.plat && this.utile(o) && !h.plat.includes(o.t)) { h.plat.push(o.t); delete this.on[m.k]; this.ev('pop'); return; }
      if (h && o && o.plat && this.utile(h) && !o.plat.includes(h.t)) { o.plat.push(h.t); s.h = null; this.ev('pop'); }
    }
    note() { return this.buts.filter((b) => this.pts >= b).length; }
    vise(s) { const x = s.x + s.dx * 0.6, y = s.y + s.dy * 0.6; let b = null, bd = 0.95; for (const m of this.S.meubles) { const d = Math.hypot(m.x + 0.5 - x, m.y + 0.5 - y); if (d < bd) { bd = d; b = m; } } return b; }
    input(i, a) { if (a.t === 'f' && this.ph === 'jeu') { const s = this.s[i]; if (s.cd <= 0 && !s.eau) { s.cd = 0.18; this.agir(s, this.vise(s)); } } }

    /* ---------- Robots ---------- */
    zone(s) { return this.S.comp[Math.floor(s.x) + Math.floor(s.y) * W]; }
    /** Meubles d'un genre que s peut atteindre, du plus proche au plus loin. */
    pres(s, f) { const z = this.zone(s); return this.S.meubles.filter((m) => m.zones.includes(z) && f(m)).sort((a, b) => Math.hypot(a.x + 0.5 - s.x, a.y + 0.5 - s.y) - Math.hypot(b.x + 0.5 - s.x, b.y + 0.5 - s.y)); }
    coinPris(k) { return this.s.some((q) => q.coin === k && this.bot(q.i) && !this.P[q.i].out); }
    /** Ce que le robot veut toucher maintenant ; { attendre } : se placer devant sans rien faire. */
    idee(s) {
      const h = s.h, genre = (c) => this.pres(s, (m) => m.ch === c), poub = genre('X')[0], range = () => this.pres(s, (m) => m.ch === 'C' && !this.on[m.k] && !this.coinPris(m.k))[0] || poub || null; // de quoi mettre de côté
      const posteAutre = (k) => this.s.some((q) => q !== s && q.poste === k && this.bot(q.i)); let P = null; // poste : la planche ou le feu où l'on a posé quelque chose
      if (s.poste !== undefined) { const q = this.on[s.poste]; if (!q || !q.t) s.poste = undefined; else P = { m: this.S.par.get(s.poste), o: q }; }
      const cuire = (x) => { const l = genre(CRU[x.t]), m = l.find((q) => !this.on[q.k]); return m || (l[0] ? { attendre: l[0] } : null); }, crud = (x) => x.t && !x.pret && !x.brule && CRU[x.t] && genre(CRU[x.t]).length;
      if (!genre('L').length) { // de ce côté on ne sert pas : on prépare et on expédie par le tapis
        const dep = this.pres(s, (m) => TAPIS[m.ch] && this.S.par.get(m.suite) && TAPIS[this.S.par.get(m.suite).ch]);
        if (h) { if (h.brule || h.plat) return poub || range(); if (crud(h)) return cuire(h); const m = dep.find((q) => !this.on[q.k]); return m || (dep[0] ? { attendre: dep[0] } : range()); }
        if (P) return P.o.pret || P.o.brule ? P.m : { attendre: P.m };
        const la = {}; const plus = (o) => { if (!o) return; if (o.plat) o.plat.forEach((t) => { la[t] = (la[t] || 0) + 1; }); else if (!o.brule) la[o.t] = (la[o.t] || 0) + 1; }; Object.values(this.on).forEach(plus); this.s.forEach((q) => plus(q.h));
        for (const c of this.cmd) for (const t of PLATS[c.p][1]) { if (la[t] > 0) { la[t]--; continue; } const b = genre(t)[0]; if (b) return b; } return null;
      }
      const coin = this.S.par.get(s.coin), o = this.on[s.coin], prises = this.s.filter((q) => q !== s && this.bot(q.i) && q.cmd).map((q) => q.cmd); if (!coin.zones.includes(this.zone(s))) return null;
      if (!this.cmd.some((c) => c.id === s.cmd)) { const c = this.cmd.find((x) => !prises.includes(x.id)) || this.cmd[0]; s.cmd = c ? c.id : 0; } const c = this.cmd.find((x) => x.id === s.cmd); if (!c) return null;
      const veut = PLATS[c.p][1], plat = h && h.plat ? h : o && o.plat ? o : null, manque = veut.filter((x) => !(plat && plat.plat.includes(x)));
      if (plat && plat.plat.some((x) => !veut.includes(x))) return h ? (h.plat ? poub : range()) : coin;
      if (h && h.plat) return !manque.length ? genre('L')[0] : o ? poub : coin;
      if (h) { if (h.brule) return poub; const utilise = this.cmd.some((x) => PLATS[x.p][1].includes(h.t)); if (!manque.includes(h.t)) return utilise ? range() : poub; if (this.utile(h)) return o && o.plat ? coin : range(); return crud(h) ? cuire(h) : range(); }
      if (P && (P.o.brule || (P.o.pret && (!o || !o.plat || manque.includes(P.o.t))))) return P.m;
      if (!o) return genre('a')[0]; if (!o.plat || !manque.length) return coin;
      if (P && manque.includes(P.o.t)) return P.o.pret ? P.m : { attendre: P.m }; if (P) s.poste = undefined;
      const la = this.pres(s, (m) => this.on[m.k] && this.on[m.k].t && !this.coinPris(m.k) && !posteAutre(m.k)), bout = (m) => TAPIS[m.ch];
      const pret = la.find((m) => manque.includes(this.on[m.k].t) && this.utile(this.on[m.k])) || la.find((m) => manque.includes(this.on[m.k].t) && !this.on[m.k].brule && 'C1234'.includes(m.ch)); if (pret) return pret;
      for (const x of manque) { const b = genre(x)[0]; if (b) return b; }
      return la.find((m) => bout(m) || this.on[m.k].brule) || null; // ce qui bouche le tapis ou un feu
    }
    /** Prochaine case vers l'une des cases voulues. Un pont qui va se retirer compte comme de l'eau. */
    chemin(x, y, buts) {
      const S = this.S, k = (a, b) => a + b * W, B = new Set(buts.map(([a, b]) => k(a, b))), de = new Map([[k(x, y), -1]]), q = [[x, y]], dessus = '=#'.includes(S.ch(x, y)), va = (a, b) => { const c = S.ch(a, b); return S.sec(a, b) && (!'=#'.includes(c) || dessus || pontOuvert(c, this.tn) > 1.9); };
      for (let n = 0; n < q.length; n++) { const [a, b] = q[n]; if (B.has(k(a, b))) { let c = k(a, b); while (de.get(c) !== -1 && de.get(c) !== k(x, y)) c = de.get(c); return [c % W, (c / W) | 0]; } for (const [dx, dy] of V4) { const X = a + dx, Y = b + dy; if (va(X, Y) && !de.has(k(X, Y))) { de.set(k(X, Y), k(a, b)); q.push([X, Y]); } } }
      return null;
    }
    robot(s, dt) {
      s.re -= dt; const but = this.idee(s), x = Math.floor(s.x), y = Math.floor(s.y); if (!but) { if ('=#'.includes(this.S.ch(x, y))) { const n = this.chemin(x, y, [[Math.floor(s.x0), Math.floor(s.y0)]]); return n ? this.versCase(s, n) : [0, 0]; } return [0, 0]; }
      const m = but.attendre || but, z = this.zone(s), cases = m.acces.filter(([a, b]) => this.S.comp[a + b * W] === z);
      if (cases.some(([a, b]) => a === x && b === y) && Math.hypot(s.x - x - 0.5, s.y - y - 0.5) < 0.2) {
        s.dx = m.x - x; s.dy = m.y - y;
        if (!but.attendre && s.re <= 0) { const h = s.h; this.agir(s, m); if (h && !s.h && (m.ch === 'D' || m.ch === 'F')) s.poste = m.k; s.re = [1.1, 0.55, 0.22][this.cfg.bot]; }
        return [0, 0];
      }
      const n = this.chemin(x, y, cases); return n ? this.versCase(s, n) : [0, 0];
    }
    versCase(s, n) { const dx = n[0] + 0.5 - s.x, dy = n[1] + 0.5 - s.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d * 8); return [dx / d * k, dy / d * k]; }

    /* ---------- Déroulement ---------- */
    step(dt) {
      this.tm -= dt; const tot = `Niveau ${this.k + 1}/${this.nb}`;
      if (this.ph === 'avant') { this.info = tot; if (this.tm <= 0) { this.ph = 'jeu'; this.ev('jump'); } return; }
      if (this.ph === 'bilan') { this.info = tot; if (this.tm <= 0) { if (this.k + 1 < this.nb) this.cuisine(this.k + 1); else { const e = this.etoiles.reduce((a, b) => a + b, 0); this.finish(`Fin du service : ${e} étoile${e > 1 ? 's' : ''} sur ${this.nb * 3} !`); } } return; }
      this.tn += dt; const reste = this.cfg.duration - this.tn; this.info = `${tot} · ${Math.max(0, Math.ceil(reste))} s · ${this.pts}/${this.buts[Math.min(2, this.note())]} pts ${'★'.repeat(this.note())}${'☆'.repeat(3 - this.note())}`;
      if (reste <= 0) { this.ph = 'bilan'; this.tm = 7; this.etoiles.push(this.note()); this.ev(this.note() ? 'win' : 'bad'); return; }
      this.att -= dt; if (this.att <= 0 && this.cmd.length < 5) { this.commande(); this.att = this.cfg.rythme * this.S.N.rythme * U.rnd(0.8, 1.2) * (this.cmd.length < 2 ? 0.5 : 1); }
      for (const c of this.cmd.slice()) if ((c.t -= dt) <= 0) { this.cmd.splice(this.cmd.indexOf(c), 1); this.ratees++; this.ev('bad'); this.say(`Commande ratée : ${PLATS[c.p][0]}`); }
      for (const m of this.S.meubles) {
        const o = this.on[m.k]; if (!o) continue;
        if (m.suite !== undefined) { const n = this.S.par.get(m.suite); if (n && TAPIS[n.ch] && !this.on[n.k]) { o.av = (o.av || 0) + dt * 1.5; if (o.av >= 1) { o.av = 0; delete this.on[m.k]; this.on[n.k] = o; } } else o.av = 0; continue; }
        if (!o.t) continue;
        if (m.ch === 'D' && !o.pret) { o.q += dt / 2.2; if (o.q >= 1) { o.pret = 1; this.ev('tick'); } }
        if (m.ch === 'F' && !o.brule) { o.q += dt / 5; if (o.q >= 1 && !o.pret) { o.pret = 1; this.ev('pick'); } if (o.q >= 3) { o.brule = 1; this.ev('bad'); this.say(`Trop cuit : ${INGR[o.t][0]} à jeter !`); } }
      }
      this.rue(dt); const R = 0.3, libre = (x, y) => [[-R, -R], [R, -R], [-R, R], [R, R]].every(([a, b]) => this.S.sol(Math.floor(x + a), Math.floor(y + b)));
      for (const s of this.s) {
        if (this.P[s.i].out) continue; s.cd = Math.max(0, s.cd - dt); if (s.eau) { s.eau = Math.max(0, s.eau - dt); if (!s.eau) { s.x = s.x0; s.y = s.y0; s.vx = s.vy = 0; } continue; }
        const bot = this.bot(s.i), c = this.S.ch(Math.floor(s.x), Math.floor(s.y)), [dx, dy] = bot ? this.robot(s, dt) : U.dir(this.P[s.i].k), v = 3.6, glace = c === '*' && !bot, a = glace ? Math.min(1, dt * 2.6) : 1;
        if (!bot && (dx || dy)) { s.dx = Math.sign(dx) * (Math.abs(dx) >= Math.abs(dy) ? 1 : 0); s.dy = s.dx ? 0 : Math.sign(dy); }
        s.vx += (dx * v - s.vx) * a; s.vy += (dy * v - s.vy) * a; let mx = s.vx * dt, my = s.vy * dt; const t = ROULE[c]; if (t && !(bot && !dx && !dy)) { const droit = Math.abs(dx) > Math.abs(dy); if (!bot || droit) mx += t[0] * 1.5 * dt; if (!bot || !droit) my += t[1] * 1.5 * dt; }
        for (const g of this.gens) { const ex = s.x - g.x, ey = s.y - g.y, d = Math.hypot(ex, ey); if (d < 0.62) { mx += (g.vx * 1.15 + (g.vx ? 0 : (Math.sign(ex) || 1) * 1.3)) * dt; my += (g.vy * 1.15 + (g.vy ? 0 : (Math.sign(ey) || 1) * 1.3)) * dt; if (!g.b) { g.b = 1; this.ev('tock'); } } }
        if (libre(s.x + mx, s.y)) s.x += mx; else { s.vx = 0; if (bot && libre(s.x + mx, Math.floor(s.y) + 0.5)) s.y += U.clamp(Math.floor(s.y) + 0.5 - s.y, -v * dt, v * dt); }
        if (libre(s.x, s.y + my)) s.y += my; else { s.vy = 0; if (bot && libre(Math.floor(s.x) + 0.5, s.y + my)) s.x += U.clamp(Math.floor(s.x) + 0.5 - s.x, -v * dt, v * dt); }
        s.va = dx || dy ? 1 : 0;
      }
      if (this.cfg.collisions) this.heurts(dt, libre);
      for (const s of this.s) {
        if (this.P[s.i].out || s.eau) continue; const q = this.S.ch(Math.floor(s.x), Math.floor(s.y)); if (q === '~' || ('=#'.includes(q) && !pontOuvert(q, this.tn))) { s.eau = 2.6; s.h = null; this.ev('splash'); this.say(`${this.P[s.i].name} tombe à l’eau !`); }
      }
    }
    /** Les cuisiniers se bousculent : celui qui avance pousse l'autre, jamais dans l'eau. Un robot coincé finit par se faufiler. */
    heurts(dt, libre) {
      const D = 0.62, l = this.s.filter((s) => !this.P[s.i].out && !s.eau), va = (s, x, y) => { if (!libre(s.x + x, s.y + y)) return false; const c = this.S.ch(Math.floor(s.x + x), Math.floor(s.y + y)); if (c === '~' || ('=#'.includes(c) && !pontOuvert(c, this.tn))) return false; s.x += x; s.y += y; return true; };
      const pousse = (s, x, y) => { const a = Math.abs(x) < 1e-6 || va(s, x, 0), b = Math.abs(y) < 1e-6 || va(s, 0, y); return a && b; }, touche = new Set();
      for (let n = 0; n < 2; n++) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
        const a = l[i], b = l[j]; if (a.fan > 0 || b.fan > 0) continue; let x = b.x - a.x, y = b.y - a.y, d = Math.hypot(x, y); if (d >= D) continue; if (d < 0.01) { x = 0.01; y = 0.005 * (i - j); d = Math.hypot(x, y); }
        const e = Math.min((D - d) / 2, 0.08); x *= e / d; y *= e / d; if (!pousse(a, -x, -y)) pousse(b, x, y); if (!pousse(b, x, y)) pousse(a, -x, -y); touche.add(a); touche.add(b);
      }
      for (const s of l) { s.fan = Math.max(0, s.fan - dt); if (!this.bot(s.i)) continue; s.bl = touche.has(s) && s.va ? s.bl + dt : Math.max(0, s.bl - dt * 2); if (s.bl > 0.5) { s.bl = 0; s.fan = 1.1; } }
    }
    /** Les passants marchent droit devant eux et poussent ceux qui gênent. */
    rue(dt) {
      const l = this.S.N.gens; if (!l) return; for (const g of this.gens) { g.x += g.vx * dt; g.y += g.vy * dt; } this.gens = this.gens.filter((g) => g.x > -1.5 && g.x < W + 1.5 && g.y > -1.5 && g.y < H + 1.5);
      if ((this.passe -= dt) <= 0 && this.gens.length < 7) { this.passe = U.rnd(1.3, 3.2) / Math.max(1, l.length * 0.7); const f = U.pick(l), v = U.rnd(1.5, 2.3) * f.s, h = f.y !== undefined; this.gens.push({ i: (this.ng = (this.ng || 0) + 1), x: h ? (f.s > 0 ? -1 : W + 1) : f.x, y: h ? f.y : f.s > 0 ? -1 : H + 1, vx: h ? v : 0, vy: h ? 0 : v, c: U.int(0, 5) }); }
    }
    /** Partie rouverte ailleurs : la salle se recalcule. */
    refaire() { this.S = salle(this.n, !!this.ouvre); }
    drop(i) { const s = this.s[i]; s.h = null; if (this.S.nc > 1 && !this.ouvre) { const z = new Set(this.active().map((j) => this.zone(this.s[j]))); if (z.size < this.S.nc) { this.ouvre = true; this.S = salle(this.n, true); for (const k in this.on) if (!this.S.par.has(+k)) delete this.on[k]; this.say('La porte s’ouvre : quelqu’un manque de l’autre côté'); } } }
    view() {
      return { n: this.n, o: this.ouvre ? 1 : 0, ph: this.ph, k: this.k, nb: this.nb, tm: Math.max(0, Math.ceil(this.tm)), pts: this.pts, buts: this.buts, et: this.etoiles, sv: this.servies, ra: this.ratees, po: [U.r1(pontOuvert('=', this.tn)), U.r1(pontOuvert('#', this.tn))], g: this.gens.map((g) => ({ i: g.i, x: U.r2(g.x), y: U.r2(g.y), c: g.c, s: Math.sign(g.vx || g.vy), h: g.vx ? 1 : 0 })),
        p: this.s.map((s) => ({ i: s.i, x: U.r2(s.x), y: U.r2(s.y), dx: s.dx, dy: s.dy, h: s.h, e: s.eau ? U.r1(s.eau) : 0 })), on: Object.entries(this.on).map(([k, o]) => [+k, o.plat ? { plat: o.plat } : { t: o.t, pret: o.pret, brule: o.brule, q: U.r2(o.q) }, U.r2(o.av || 0)]), c: this.cmd.map((c) => [c.p, U.r2(c.t / c.T)]) };
    }
  }
  GM.CUISINE = { salle, PLATS, INGR, pontOuvert };
  const COUL = { t: '#e63946', s: '#70c14a', p: '#e0a458', v: '#c9576b', f: '#ffd23f', r: '#efe3bd', n: '#ff8a5c', w: '#8fc93a', g: '#f2c14e', e: '#f4d58d', k: '#b98a4e', z: '#f3e3c3', h: '#c9a27e', c: '#f7e7b4', i: '#ef2d4a', y: '#ffe04a', j: '#5b3420' };
  const FOND = 'zgcer'; // servis sous les autres : pâte, galette, crêpe, spaghetti, riz
  function aliment(c, o, x, y, r) {
    if (o.plat) {
      c.fillStyle = '#fff'; U.circ(c, x, y, r * 1.35); c.fill(); c.strokeStyle = '#9aa5b1'; c.lineWidth = 2; c.stroke();
      const b = o.plat.find((t) => FOND.includes(t)), l = o.plat.filter((t) => t !== b), d = l.length > 1 ? r * (b ? 0.5 : 0.55) : 0; if (b) aliment(c, { t: b, pret: 1 }, x, y, r * 1.02);
      l.forEach((t, k) => aliment(c, { t, pret: 1 }, x + Math.cos(k * 6.283 / l.length) * d, y + Math.sin(k * 6.283 / l.length) * d, r * (b ? 0.52 : 0.62))); return;
    }
    const col = o.brule ? '#2b2b2b' : o.t === 'v' && o.pret ? '#7a4a2b' : COUL[o.t], cru = !o.pret && !o.brule, f = c.fillStyle = col, trait = (s, w) => { c.strokeStyle = s; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); }, rond = (a, b, q, s) => { c.fillStyle = s || f; U.circ(c, x + a * r, y + b * r, q * r); c.fill(); };
    const sombre = o.brule ? '#111' : null, trois = (dessin) => { for (const [a, b] of [[-0.5, -0.35], [0.48, -0.4], [0, 0.48]]) dessin(a, b); };
    switch (o.t) {
      case 'p': U.rr(c, x - r, y - r * 0.75, r * 2, r * 1.5, r * 0.6); c.fill(); c.fillStyle = '#f6d7a0'; U.rr(c, x - r * 0.65, y - r * 0.45, r * 1.3, r * 0.9, r * 0.3); c.fill(); return;
      case 'r': // riz : sac de grains, puis boule blanche
        if (cru) { U.rr(c, x - r * 0.8, y - r * 0.75, r * 1.6, r * 1.7, r * 0.35); c.fill(); c.fillStyle = '#c94f4f'; c.fillRect(x - r * 0.8, y - r * 0.25, r * 1.6, r * 0.4); for (const [a, b] of [[-0.35, 0.5], [0.1, 0.6], [0.4, 0.4]]) rond(a, b, 0.12, '#fff'); return; }
        U.rr(c, x - r, y - r * 0.62, r * 2, r * 1.3, r * 0.55); c.fillStyle = sombre || '#fff'; c.fill(); trait(sombre || '#8f99a6', 1.8); for (const [a, b] of [[-0.5, -0.15], [0.05, 0.2], [0.5, -0.1], [-0.2, 0.35]]) rond(a, b, 0.09, '#d9dde4'); return;
      case 'n': { // saumon : pavé, puis tranches
        const pave = (X, Y, w, h) => { c.fillStyle = f; U.rr(c, X - w / 2, Y - h / 2, w, h, h * 0.4); c.fill(); c.beginPath(); for (const q of [-0.25, 0.02, 0.29]) { c.moveTo(X + w * q - h * 0.15, Y - h * 0.38); c.lineTo(X + w * q + h * 0.15, Y + h * 0.38); } trait('#ffe1d2', Math.max(1, h * 0.1)); };
        if (cru) pave(x, y, r * 2.1, r * 1.35); else for (const b of [-0.6, 0, 0.6]) pave(x, y + b * r, r * 1.8, r * 0.55); return; }
      case 'w': c.beginPath(); c.moveTo(x - r * 0.8, y + r * 0.6); c.quadraticCurveTo(x - r * 0.7, y - r * 0.3, x, y - r * 0.9); c.quadraticCurveTo(x + r * 0.8, y - r * 0.2, x + r * 0.8, y + r * 0.6); c.closePath(); c.fill(); c.beginPath(); c.arc(x, y + r * 0.1, r * 0.35, 0.4, 5); trait('#6aa51f', 1.6); return;
      case 'g': rond(0, 0, 1); trait('#d9962b', 1.6); for (const [a, b] of [[-0.4, -0.3], [0.35, -0.45], [0.1, 0.2], [-0.45, 0.4], [0.55, 0.35]]) rond(a, b, 0.13, '#c9832a'); return;
      case 'e':
        if (cru) { c.beginPath(); for (const q of [-0.5, -0.25, 0, 0.25, 0.5]) { c.moveTo(x + q * r * 1.5, y - r); c.lineTo(x + q * r * 0.8, y + r); } trait('#e0b04f', r * 0.2); c.fillStyle = '#c94f4f'; c.fillRect(x - r * 0.62, y - r * 0.15, r * 1.24, r * 0.3); return; }
        rond(0, 0, 1, sombre || '#f0c75e'); for (const q of [0.78, 0.5, 0.22]) { c.beginPath(); c.arc(x, y, r * q, q * 9, q * 9 + 5); trait(sombre || '#c8932e', 1.5); } return;
      case 'k':
        c.beginPath(); c.ellipse(x, y, r * 1.1, r * 0.8, -0.3, 0, 7); c.fillStyle = cru ? f : sombre || '#e8b84a'; c.fill(); if (cru) { rond(-0.4, 0.05, 0.1, '#8a6233'); rond(0.3, -0.25, 0.1, '#8a6233'); rond(0.15, 0.35, 0.1, '#8a6233'); } else { c.beginPath(); c.ellipse(x, y, r * 0.68, r * 0.36, -0.3, 0, 7); c.fillStyle = sombre || '#fff1b8'; c.fill(); } return;
      case 'z': rond(0, 0, 1, cru ? f : sombre || '#d99a45'); if (cru) { trait('#d5bf93', 1.6); rond(-0.25, -0.2, 0.14, '#fff6df'); rond(0.35, 0.3, 0.14, '#fff6df'); } else rond(0, 0, 0.78, sombre || '#f7d98c'); return;
      case 'c':
        if (cru) { rond(0, 0, 1, '#5d6b7a'); rond(0, 0, 0.78, f); c.beginPath(); c.arc(x, y, r * 0.42, 0.5, 3.6); trait('#e3c97e', 1.6); return; }
        rond(0, 0, 1, sombre || '#eebf62'); for (const [a, b, q] of [[-0.4, -0.35, 0.18], [0.3, -0.5, 0.12], [0.45, 0.25, 0.2], [-0.2, 0.45, 0.15]]) rond(a, b, q, sombre || '#cf9438'); return;
      case 'j': U.rr(c, x - r * 0.95, y - r * 0.7, r * 1.9, r * 1.4, r * 0.2); c.fill(); c.beginPath(); for (const q of [-0.32, 0.32]) { c.moveTo(x + q * r, y - r * 0.55); c.lineTo(x + q * r, y + r * 0.55); } c.moveTo(x - r * 0.8, y); c.lineTo(x + r * 0.8, y); trait('#8a5a3a', 1.6); return;
      case 'h': { const pied = (X, Y, q) => { c.fillStyle = '#f4e6d2'; U.rr(c, X - q * 0.3, Y, q * 0.6, q * 0.85, q * 0.2); c.fill(); c.fillStyle = f; c.beginPath(); c.arc(X, Y + q * 0.1, q * 0.85, Math.PI, 0); c.closePath(); c.fill(); }; if (cru) pied(x, y, r * 1.1); else trois((a, b) => pied(x + a * r, y + b * r - r * 0.15, r * 0.55)); return; }
      case 'i':
        if (cru) { c.beginPath(); c.moveTo(x, y + r); c.quadraticCurveTo(x - r * 1.3, y - r * 0.2, x - r * 0.6, y - r * 0.6); c.quadraticCurveTo(x, y - r * 0.9, x + r * 0.6, y - r * 0.6); c.quadraticCurveTo(x + r * 1.3, y - r * 0.2, x, y + r); c.fill(); for (const [a, b] of [[-0.35, -0.1], [0.35, -0.1], [0, 0.3]]) rond(a, b, 0.09, '#ffd9a0'); c.fillStyle = '#3a9a45'; c.fillRect(x - r * 0.45, y - r * 0.95, r * 0.9, r * 0.3); return; }
        trois((a, b) => { rond(a, b, 0.48); rond(a, b, 0.22, '#ffc2c9'); }); return;
      case 'y': if (cru) { c.beginPath(); c.arc(x, y - r * 0.7, r * 1.15, 0.35, 2.8); trait('#e0b400', r * 0.75); c.beginPath(); c.arc(x, y - r * 0.7, r * 1.15, 0.4, 2.75); trait(f, r * 0.55); return; } trois((a, b) => { rond(a, b, 0.48, '#f2cf3a'); rond(a, b, 0.37, '#fff3b0'); rond(a, b, 0.1, '#b98a2e'); }); return;
    }
    if (o.pret && CRU[o.t] === 'D') { for (const [a, b] of [[-0.5, -0.3], [0.45, -0.4], [0, 0.45]]) { c.fillStyle = f; U.circ(c, x + a * r, y + b * r, r * 0.55); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1; c.stroke(); } return; }
    if (o.t === 'f') { c.beginPath(); c.moveTo(x - r, y + r * 0.6); c.lineTo(x + r, y + r * 0.6); c.lineTo(x + r, y - r * 0.1); c.lineTo(x - r * 0.3, y - r * 0.8); c.closePath(); c.fill(); for (const [a, b] of [[-0.2, 0.15], [0.5, 0.25]]) rond(a, b, 0.17, '#e0a800'); return; }
    U.circ(c, x, y, r); c.fill();
    if (o.t === 't') { c.fillStyle = '#3a7d44'; c.fillRect(x - 2, y - r - 3, 4, 6); } if (o.t === 's') { c.strokeStyle = '#3f8f2f'; c.lineWidth = 1.5; for (const k of [0.35, 0.68]) { U.circ(c, x, y, r * k); c.stroke(); } }
  }
  const PASSANT = [['#e76f51', '#f1c9a5'], ['#457b9d', '#8d5a3b'], ['#6a4c93', '#e8b98a'], ['#2a9d8f', '#c98f63'], ['#d62828', '#f3d5bb'], ['#3d405b', '#a9714b']];
  const etoile = (c, x, y, r, col) => { c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fillStyle = col; c.fill(); };
  GM.engine('cuisine', {
    create: (c, P) => new G(c, P), lerp: ['p', 'g'], jump: 2, nocount: true, hud: 'left', pads: 'UDLRF', pad4: true, tlabel: { F: 'Prendre / poser' }, wide: true,
    keys: '{MOVE} : se déplacer. {F} : prendre, poser, assembler, servir. La découpe et la cuisson se font toutes seules',
    theme: { bg: '#8ecae6', fg: '#23303d', ac: '#ffb703', panel: 'rgba(255,252,243,.95)', font: "'Fredoka',sans-serif", gfont: 'Fredoka:wght@500;700', rad: '14px' },
    client(C) {
      const Q = 64; let S = null, cle = '', nuit = null, t = 0; const F = (c, p, s) => { c.font = `${p} ${s}px Fredoka,sans-serif`; };
      /** Texte sur plusieurs lignes, centré ; renvoie la hauteur écrite. */
      const texte = (c, s, x, y, l, h) => { let a = '', n = 0; for (const m of s.split(' ')) { if (a && c.measureText(a + ' ' + m).width > l) { c.fillText(a, x, y + n++ * h); a = m; } else a = a ? a + ' ' + m : m; } c.fillText(a, x, y + n++ * h); return n * h; };
      function sols(c, g) {
        const P = S.N.pal, V = S.g;
        V.forEach((l, y) => l.forEach((ch, x) => {
          const X = x * Q, Y = y * Q; if (!'.:*~=#↑→↓←'.includes(ch)) { c.fillStyle = P[0]; c.fillRect(X, Y, Q, Q); return; }
          if (ch === ':') { c.fillStyle = (x + y) % 2 ? '#8b939c' : '#949ca5'; c.fillRect(X, Y, Q, Q); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 2; c.strokeRect(X + 1, Y + 1, Q - 2, Q - 2); return; }
          if ('~=#'.includes(ch)) {
            c.fillStyle = '#2f86b5'; c.fillRect(X, Y, Q, Q); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 3; c.lineCap = 'round'; for (const k of [18, 44]) { c.beginPath(); const d = Math.sin(t * 1.6 + x + y * 2 + k) * 5; c.moveTo(X + 12 + d, Y + k); c.quadraticCurveTo(X + 22 + d, Y + k - 6, X + 32 + d, Y + k); c.quadraticCurveTo(X + 42 + d, Y + k + 6, X + 52 + d, Y + k); c.stroke(); }
            if (ch !== '~') { const r = g.po[ch === '=' ? 0 : 1], ferme = 1 - U.clamp(r / 0.35, 0, 1), al = r > 0 && r < 1.7 && Math.sin(t * 16) > 0; if (r > 0) { const w = Q * (1 - ferme); c.fillStyle = al ? '#ff8c42' : '#a9743c'; c.fillRect(X, Y + (Q - w) / 2 + 3, Q, Math.max(0, w - 6)); c.strokeStyle = '#6e4520'; c.lineWidth = 3; for (let k = 8; k < Q; k += 16) { c.beginPath(); c.moveTo(X + k, Y + (Q - w) / 2 + 3); c.lineTo(X + k, Y + (Q + w) / 2 - 3); c.stroke(); } } else { c.strokeStyle = 'rgba(255,255,255,.55)'; c.setLineDash([7, 7]); c.strokeRect(X + 4, Y + 6, Q - 8, Q - 12); c.setLineDash([]); } } return;
          }
          c.fillStyle = (x + y) % 2 ? P[0] : P[1]; c.fillRect(X, Y, Q, Q);
          if (ch === '*') { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.lineCap = 'round'; const k = (x * 7 + y * 13) % 24; c.beginPath(); c.moveTo(X + 12 + k, Y + 22); c.lineTo(X + 22 + k, Y + 12); c.moveTo(X + 14 + k, Y + 34); c.lineTo(X + 34 + k * 0.6, Y + 14); c.stroke(); }
          const r = ROULE[ch]; if (r) { c.fillStyle = '#4b5563'; c.fillRect(X, Y, Q, Q); c.save(); c.beginPath(); c.rect(X, Y, Q, Q); c.clip(); c.translate(X + Q / 2, Y + Q / 2); c.rotate(Math.atan2(r[1], r[0])); c.strokeStyle = '#ffd166'; c.lineWidth = 6; c.lineCap = 'round'; for (let k = -2; k < 3; k++) { const a = k * 32 + (t * 48) % 32; c.beginPath(); c.moveTo(a - 7, -13); c.lineTo(a + 5, 0); c.lineTo(a - 7, 13); c.stroke(); } c.restore(); }
        }));
      }
      function meuble(c, m) {
        const P = S.N.pal, x = m.x * Q, y = m.y * Q, cx = x + Q / 2, cy = y + Q / 2, L = m.ch === 'L', T = TAPIS[m.ch];
        if (T) { c.fillStyle = '#374151'; c.fillRect(x, y, Q, Q); c.save(); c.beginPath(); c.rect(x, y, Q, Q); c.clip(); c.translate(cx, cy); c.rotate(Math.atan2(T[1], T[0])); c.fillStyle = '#59636f'; c.fillRect(-Q / 2, -Q / 2 + 7, Q, Q - 14); c.strokeStyle = '#8a95a3'; c.lineWidth = 4; for (let k = -2; k < 3; k++) { const a = k * 21 + (t * 40) % 21; c.beginPath(); c.moveTo(a - 5, -14); c.lineTo(a + 4, 0); c.lineTo(a - 5, 14); c.stroke(); } c.restore(); return; }
        c.fillStyle = L ? '#2a9d8f' : P[2]; c.fillRect(x, y, Q, Q); c.fillStyle = L ? '#57c5b6' : P[3]; U.rr(c, x + 3, y + 3, Q - 6, Q - 10, 8); c.fill();
        if (COUL[m.ch]) { c.fillStyle = '#7f5539'; U.rr(c, x + 8, y + 8, Q - 16, Q - 20, 6); c.fill(); for (const [a, b] of [[-10, -5], [10, -3], [0, 7]]) aliment(c, { t: m.ch }, cx + a, cy + b - 3, 11); }
        if (m.ch === 'a') for (const k of [6, 1, -4]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(cx, cy + k, 22, 14, 0, 0, 7); c.fill(); c.strokeStyle = '#9aa5b1'; c.lineWidth = 2; c.stroke(); }
        if (m.ch === 'D') { c.fillStyle = '#f2cc8f'; U.rr(c, x + 9, y + 10, Q - 18, Q - 24, 5); c.fill(); c.fillStyle = '#adb5bd'; c.fillRect(x + Q - 18, y + 12, 6, 22); c.fillStyle = '#4a4e69'; c.fillRect(x + Q - 18, y + 34, 6, 14); }
        if (m.ch === 'F') { c.fillStyle = '#343a40'; U.circ(c, cx, cy - 2, 24); c.fill(); c.strokeStyle = '#ff7b2e'; c.lineWidth = 3; U.circ(c, cx, cy - 2, 17); c.stroke(); }
        if (m.ch === 'X') { c.fillStyle = '#6c757d'; U.rr(c, x + 14, y + 12, Q - 28, Q - 24, 6); c.fill(); c.fillStyle = '#495057'; c.fillRect(x + 10, y + 9, Q - 20, 7); }
        if (L) { c.fillStyle = '#fff'; F(c, 700, 14); c.textAlign = 'center'; c.fillText('SERVICE', cx, cy + 3); }
      }
      function cuistot(c, p) {
        const P = C.P[p.i]; if (P.out) return; const x = p.x * Q, y = p.y * Q;
        if (p.e) { const a = 2.6 - p.e; c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; for (let k = 0; k < 3; k++) { const r = ((a * 26 + k * 13) % 40); c.globalAlpha = 1 - r / 40; c.beginPath(); c.ellipse(x, y, r, r * 0.6, 0, 0, 7); c.stroke(); } c.globalAlpha = 1; F(c, 700, 14); c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#fff'; c.strokeText('plouf !', x, y - 16); c.fillStyle = '#1d5f85'; c.fillText('plouf !', x, y - 16); return; }
        c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(x, y + 16, 20, 8, 0, 0, 7); c.fill(); if (p.i === C.me) { c.strokeStyle = '#fff'; c.lineWidth = 4; U.circ(c, x, y, 25); c.stroke(); } c.fillStyle = P.color; U.circ(c, x, y, 20); c.fill(); c.strokeStyle = p.i === C.me ? '#23303d' : 'rgba(0,0,0,.25)'; c.lineWidth = 3; c.stroke();
        GM.Skins.chapeau(c, GM.Skins.de('chapeau', P), x, y, 20, P.color);
        c.fillStyle = '#23303d'; for (const s of [-6, 6]) { U.circ(c, x + s + p.dx * 7, y - 2 + p.dy * 6, 2.8); c.fill(); } if (p.h) aliment(c, p.h, x + p.dx * 24, y + 6 + p.dy * 20, 13);
        F(c, 700, 13); c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.85)'; c.strokeText(P.name, x, y + 36); c.fillStyle = '#23303d'; c.fillText(P.name, x, y + 36);
      }
      const passant = (c, g) => { const x = g.x * Q, y = g.y * Q, [h, p] = PASSANT[g.c], b = Math.sin(t * 9 + g.i) * 5; c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x, y + 17, 19, 8, 0, 0, 7); c.fill(); c.fillStyle = '#2b2d42'; c.fillRect(x - 10, y + 8 + Math.max(0, b), 8, 11); c.fillRect(x + 2, y + 8 + Math.max(0, -b), 8, 11); c.fillStyle = h; U.rr(c, x - 17, y - 10, 34, 25, 11); c.fill(); c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 2.5; c.stroke(); c.fillStyle = p; U.circ(c, x, y - 15, 12); c.fill(); c.stroke(); c.fillStyle = U.shade(h, -0.4); c.beginPath(); c.arc(x, y - 18, 12, Math.PI, 0); c.fill(); c.fillStyle = '#6b4226'; U.rr(c, x + 13, y + b * 0.4, 11, 13, 3); c.fill(); };
      function carton(c, g) { // présentation d'une salle, ou son bilan
        const N = S.N, avant = g.ph === 'avant', w = 600, h = avant ? 382 : 270, x = (W * Q - w) / 2, y = (H * Q - h) / 2 - 10; c.fillStyle = 'rgba(20,28,40,.5)'; c.fillRect(-2000, -2000, 5000, 5000); c.fillStyle = '#fffcf3'; U.rr(c, x, y, w, h, 24); c.fill(); c.fillStyle = N.pal[4]; U.rr(c, x, y, w, 58, 24); c.fill(); c.fillRect(x, y + 30, w, 28); c.textAlign = 'center'; const m = x + w / 2;
        c.fillStyle = '#fff'; F(c, 700, 25); c.fillText(avant ? `Niveau ${g.k + 1} sur ${g.nb}` : `Niveau ${g.k + 1} terminé`, m, y + 39);
        if (avant) { c.fillStyle = '#23303d'; F(c, 700, 44); c.fillText(N.nom, m, y + 114); F(c, 500, 22); texte(c, N.twist, m, y + 150, w - 70, 27); const I = [...new Set(N.plats.flatMap((q) => PLATS[q][1]))], pas = Math.min(84, (w - 30) / I.length); F(c, 700, 15); I.forEach((q, j) => { const X = m + (j - (I.length - 1) / 2) * pas; aliment(c, { t: q }, X, y + 222, 17); c.fillStyle = '#23303d'; c.fillText(INGR[q][0], X, y + 258, pas - 4); c.fillStyle = CRU[q] === 'F' ? '#d1495b' : CRU[q] ? '#2a7f86' : '#6b7580'; c.fillText(CRU[q] === 'F' ? 'à cuire' : CRU[q] ? 'à couper' : 'prêt', X, y + 277, pas - 4); }); for (let k = 0; k < 3; k++) { etoile(c, m - 170 + k * 140, y + 324, 13, '#ffb703'); c.fillStyle = '#23303d'; F(c, 700, 20); c.textAlign = 'left'; c.fillText(`${g.buts[k]} pts`, m - 150 + k * 140, y + 331); c.textAlign = 'center'; } F(c, 500, 17); c.fillStyle = '#5b6875'; c.fillText(`Début dans ${g.tm} s`, m, y + 364); return; }
        const e = g.et[g.et.length - 1] || 0; for (let k = 0; k < 3; k++) etoile(c, m + (k - 1) * 105, y + 122 - (k === 1 ? 10 : 0), k === 1 ? 46 : 38, k < e ? '#ffb703' : '#d8d3c4'); c.fillStyle = '#23303d'; F(c, 700, 30); c.fillText(`${g.pts} points`, m, y + 205); F(c, 500, 20); c.fillText(`${g.sv} plat${g.sv > 1 ? 's' : ''} servi${g.sv > 1 ? 's' : ''}, ${g.ra} raté${g.ra > 1 ? 's' : ''}`, m, y + 233); c.fillStyle = '#5b6875'; F(c, 500, 17); c.fillText(g.k + 1 < g.nb ? `À suivre : ${GM.CUISINES[g.n + 1].nom}` : 'C’était le dernier niveau', m, y + 258);
      }
      return {
        key(k, e) { if (!e.repeat && k === 'F') C.send({ t: 'f' }); },
        draw(c, w, h, g, dt) {
          t += dt; const cl = g.n + ':' + g.o; if (cl !== cle) { cle = cl; S = salle(g.n, !!g.o); } const N = S.N;
          c.fillStyle = N.pal[4]; c.fillRect(0, 0, w, h); const debout = C.touch && C.W < C.H, tete = debout ? 4.3 : 1.5; /* téléphone tenu droit : commandes agrandies, sur deux rangs */ C.fit(c, W * Q, (H + tete) * Q); c.save(); if (debout) c.scale(1.66, 1.66);
          g.c.forEach(([p, k], n) => { const x = (debout ? n % 3 : n) * 165, l = PLATS[p][1], e = l.length > 4 ? 27 : 32; if (debout && n === 3) c.translate(0, 83); c.fillStyle = '#fffcf3'; U.rr(c, x, 0, 155, 78, 10); c.fill(); c.fillStyle = '#23303d'; F(c, 700, 15); c.textAlign = 'center'; c.fillText(PLATS[p][0], x + 77, 20); l.forEach((q, j) => aliment(c, { t: q, pret: 1 }, x + 77 + (j - (l.length - 1) / 2) * e, 46, 11)); c.fillStyle = k > 0.5 ? '#70c14a' : k > 0.25 ? '#ffb703' : '#e63946'; c.fillRect(x + 8, 65, 139 * k, 7); });
          c.restore(); c.translate(0, tete * Q); c.save(); c.beginPath(); c.rect(0, 0, W * Q, H * Q); c.clip(); sols(c, g); for (const m of S.meubles) meuble(c, m);
          for (const [k, o, av] of g.on) {
            const m = S.par.get(k); if (!m) continue; const T = TAPIS[m.ch] || [0, 0], x = (m.x + T[0] * av) * Q + Q / 2, y = (m.y + T[1] * av) * Q + Q / 2 - 3; aliment(c, o, x, y, 14);
            if (o.t && (m.ch === 'D' || m.ch === 'F')) { const max = m.ch === 'D' ? 1 : o.pret ? 3 : 1, v = Math.min(1, o.q / max); c.fillStyle = '#23303d'; c.fillRect(x - 24, y + 22, 48, 7); c.fillStyle = o.brule ? '#000' : m.ch === 'F' && o.pret ? (v > 0.66 ? '#e63946' : '#ffb703') : '#70c14a'; c.fillRect(x - 23, y + 23, 46 * v, 5); }
          }
          const l = g.p.map((p) => [p.y, 0, p]).concat(g.g.map((q) => [q.y, 1, q])).sort((a, b) => a[0] - b[0]); for (const [, k, q] of l) (k ? passant : cuistot)(c, q);
          if (N.nuit && g.ph === 'jeu') { // obscurité, percée autour de chacun et des feux
            nuit = nuit || document.createElement('canvas'); if (nuit.width !== W * 32) { nuit.width = W * 32; nuit.height = H * 32; } const n = nuit.getContext('2d'); n.globalCompositeOperation = 'source-over'; n.clearRect(0, 0, W * 32, H * 32); n.fillStyle = 'rgba(8,9,26,.93)'; n.fillRect(0, 0, W * 32, H * 32); n.globalCompositeOperation = 'destination-out';
            const trou = (x, y, r) => { const d = n.createRadialGradient(x * 32, y * 32, r * 10, x * 32, y * 32, r * 32); d.addColorStop(0, '#000'); d.addColorStop(1, 'transparent'); n.fillStyle = d; n.fillRect((x - r) * 32, (y - r) * 32, r * 64, r * 64); }; for (const p of g.p) if (!C.P[p.i].out) trou(p.x, p.y, p.i === C.me ? 2.7 : 1.9); for (const m of S.meubles) if (m.ch === 'F' || m.ch === 'L') trou(m.x + 0.5, m.y + 0.5, 1.2); c.drawImage(nuit, 0, 0, W * Q, H * Q);
          }
          c.restore();
          if (!C.snap.ov && g.ph !== 'jeu') { if (debout) { c.translate(W * Q / 2, H * Q / 2); c.scale(1.36, 1.36); c.translate(-W * Q / 2, -H * Q / 2); } carton(c, g); }
        },
      };
    },
  });
})();
