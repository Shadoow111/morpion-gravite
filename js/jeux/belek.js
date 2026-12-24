/* Belek à la corde : une catégorie, une réponse chacun son tour, et un poids de dix tonnes pendu à une corde qui s'use.
   Les règles tournent chez l'hôte ; ni la durée de la corde ni le mot pouvoir ne sont envoyés aux joueurs. Écran : belek-ecran.js, mots : belek-mots.js. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, B = (GM.Belek = GM.Belek || {});
  const RECENTES = []; // dernières catégories jouées, d'une partie à l'autre
  const USURE = 5, T_INTRO = 4, T_POP = 5, T_COUP = 3.8, T_VOTE = 5, T_POUVOIR = 20, T_QUESTION = 12;

  /* ---------- Mots ---------- */
  /** Sans majuscules, accents, ponctuation ni article de tête. */
  const norm = (s) => String(s).toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[’ʼ`´]/g, "'").normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/^(les |le |la |l'|un |une |des |du |de la |de l'|d')\s*/, '').replace(/[^a-z0-9]/g, '');
  const cle = (s) => { const k = norm(s); return k.length > 3 ? k.replace(/[sx]$/, '') : k; };
  /** Vrai si a et b diffèrent d'une seule lettre (changée, ajoutée ou oubliée). */
  const presque = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i); };
  const compiles = new Map();
  /** Réponses d'une catégorie, prêtes à comparer ; deux entrées de même clé n'en font qu'une. */
  function liste(cat) {
    if (compiles.has(cat)) return compiles.get(cat);
    const vues = new Map(), l = [];
    for (const w of GM.BELEK_MOTS[cat]) {
      const f = w.split('|').map((x) => x.trim()).filter(Boolean), k = f.map(cle).filter(Boolean); if (!k.length) continue;
      let e = vues.get(k[0]); if (!e) l.push(e = { n: f[0], k: [] });
      for (const x of k) { if (!e.k.includes(x)) e.k.push(x); if (!vues.has(x)) vues.set(x, e); }
    }
    compiles.set(cat, l); return l;
  }
  /** Réponse trouvée dans la liste, ou null. Une faute de frappe est pardonnée à partir de 5 lettres. */
  function trouver(cat, s, dits) {
    const k = cle(s), l = liste(cat); if (!k) return null;
    const exact = l.find((e) => e.k.includes(k)); if (exact || k.length < 5) return exact || null;
    const p = l.filter((e) => e.k.some((x) => x.length >= 5 && presque(k, x)));
    return p.find((e) => !dits.has(e.n)) || p[0] || null;
  }
  const QUESTIONS = [
    { q: 'On fait caca, caca, caca sur…', a: ['bardella', 'jordan bardella'], r: 'Bardella' },
    { q: 'On fait pipi, pipi, pipi sur…', a: ['les nazis', 'nazi'], r: 'les nazis' },
    { q: 'On fait popo, popo, popo sur…', a: ['les fachos', 'facho'], r: 'les fachos' },
  ];
  const bonne = (q, s) => { const k = cle(s); return !!k && QUESTIONS[q].a.some((x) => { const y = cle(x); return y === k || (k.length >= 5 && y.length >= 5 && presque(k, y)); }); };
  const maj = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  class G extends GM.Base {
    constructor(c, P) {
      super(c, P);
      this.l = P.map(() => c.vies); this.tl = this.teams ? this.teams.map(() => c.vies) : null; this.max = c.vies;
      const libres = U.shuffle(B.PERSOS.map((p) => p.id)), pris = new Set(); // un personnage différent chacun
      this.c = P.map((p) => { let x = p.perso; if (!B.PERSOS.some((q) => q.id === x) || pris.has(x)) x = libres.find((y) => !pris.has(y) && !P.some((q) => q.perso === y)) || libres.find((y) => !pris.has(y)); pris.add(x); return x; });
      const h = P.filter((p) => p.type !== 'bot'); this.un = h.length > 1 && h.every((p) => p.type === 'human'); // tout le monde sur l'écran de l'hôte
      this.der = [-1, -1]; this.fini = P.map(() => 0); this.morts = 0; this.ph = 'charge'; this.r = 0; this.n = 0; this.nf = 0; this.tm = 0; this.pa = false; this.ca = ''; this.dits = new Set(); this.us = []; this.u = 0; this.ty = '';
      this.chR = c.challenge ? U.int(3, 6) : 0; this.chAt = 0; this.ch = null; this.rv = null; this.ms = null; this.vo = null; this.rj = null; this.fb = null; this.pf = -1;
    }
    /* ---------- Joueurs ---------- */
    vit(i) { return i >= 0 && !this.P[i].out && (this.tl ? this.tl[this.P[i].team] > 0 : this.l[i] > 0); }
    vivants() { return this.P.map((_, i) => i).filter((i) => this.vit(i)); }
    camps() { return this.teams.map((_, t) => t).filter((t) => this.tl[t] > 0 && this.P.some((p) => p.team === t && !p.out)); }
    gagne() { return (this.tl ? this.camps() : this.vivants()).length <= 1; }
    dans(t, der) { const l = this.P.map((_, i) => i).filter((i) => this.P[i].team === t && this.vit(i)); return l.find((i) => i > der) ?? l[0] ?? -1; }
    /** À qui passe la corde ensuite ; en équipes, toujours à l'équipe d'en face. */
    suivant(i, der) {
      if (this.tl) { const t = this.P[i].team, o = this.camps().find((x) => x !== t); return this.dans(o === undefined ? t : o, (der || this.der)[o === undefined ? t : o]); }
      for (let k = 1, n = this.P.length; k <= n; k++) if (this.vit((i + k) % n)) return (i + k) % n;
      return -1;
    }
    ordre() { const der = this.der.slice(), l = [this.turn], n = this.vivants().length; if (this.turn < 0) return []; while (l.length < n) { const j = this.suivant(l[l.length - 1], der); if (j < 0) break; if (this.tl) der[this.P[j].team] = j; l.push(j); } return l; }
    prendre(i) {
      this.turn = i; this.n++; this.ty = ''; this.rj = null; if (this.tl && i >= 0) this.der[this.P[i].team] = i;
      this.bm = null; if (i >= 0 && this.bot(i)) { const v = this.cfg.bot, l = liste(this.ca).filter((e) => !this.dits.has(e.n)); this.bm = l.length ? U.pick(l) : null; this.bt = Math.random() < [0.34, 0.2, 0.09][v] ? U.rnd(9, 15) : U.rnd(...[[3, 7.5], [2, 5.5], [1.4, 3.6]][v]); }
    }
    dire(k, t) { this.fb = { k, t, id: ++this.nf }; }
    /* ---------- Manche ---------- */
    manche(i) {
      const l = Object.keys(GM.BELEK_MOTS).filter((k) => !RECENTES.includes(k)); this.ca = U.pick(l); RECENTES.push(this.ca); if (RECENTES.length > 40) RECENTES.shift();
      this.r++; this.us = []; this.dits.clear(); this.refus = new Set(); this.fb = this.ms = this.vo = this.ch = this.rv = null; this.pf = this.par = -1; this.u = 0;
      this.pw = U.pick(liste(this.ca)).n; const a = Math.min(this.cfg.cordeMin, this.cfg.cordeMax), b = Math.max(this.cfg.cordeMin, this.cfg.cordeMax); this.reste = U.rnd(a, b); this.ecoule = 0;
      if (this.r === this.chR) this.chAt = Math.min(U.rnd(2, 8), this.reste * 0.6);
      this.prendre(i); this.phase('intro', T_INTRO); this.info = `Manche ${this.r}`;
    }
    phase(p, tm) { this.ph = p; this.tm = tm || 0; }
    accepter(e, mot) {
      const i = this.turn, nom = e ? e.n : mot; this.dits.add(nom); this.us.unshift(nom); this.dire('ok', `${nom} ✓ ${this.P[i].name} passe la corde`); this.ev('pick');
      if (this.reste < this.cfg.delai) this.reste = this.cfg.delai;
      this.prendre(this.suivant(i));
      if (e && nom === this.pw && this.par < 0) { this.par = this.pf = i; this.bp = U.rnd(1.8, 3.2); this.phase('pouvoir', T_POUVOIR); this.dire('pw', `Mot pouvoir ! ${this.P[i].name} a trouvé « ${nom} »`); this.ev('win'); }
    }
    proposer(s) {
      const mot = U.ligne(s, 40), k = cle(mot); if (!mot) return; this.ty = '';
      const e = trouver(this.ca, mot, this.dits); this.rj = null;
      if (e && !this.dits.has(e.n)) return this.accepter(e);
      this.ev('bad');
      if (e || this.us.some((x) => cle(x) === k)) return this.dire('bad', `${e ? e.n : mot} : déjà dit !`);
      if (this.refus.has(k)) return this.dire('bad', `« ${mot} » a déjà été refusé au vote`);
      this.dire('bad', `« ${mot} » n’est pas dans la liste`); if (k) this.rj = { t: mot, id: this.nf };
    }
    /* ---------- Vote ---------- */
    voter() { this.vo = { w: this.rj.t, by: this.turn, l: this.vivants().filter((i) => i !== this.turn), v: {} }; this.phase('vote', T_VOTE); this.ev('tock'); }
    voix(i, oui) { const o = this.vo; if (!o || !o.l.includes(i) || i in o.v) return; o.v[i] = oui ? 1 : 0; if (!oui || o.l.every((j) => j in o.v)) this.clore(); }
    clore() {
      const o = this.vo, oui = !Object.values(o.v).includes(0); this.vo = null; this.phase('jeu');
      if (oui) return this.accepter(null, maj(o.w));
      this.refus.add(cle(o.w)); this.rj = null; this.dire('bad', `« ${o.w} » refusé au vote`); this.ev('bad');
    }
    /* ---------- Poids qui tombe ---------- */
    cibles() { return this.tl ? this.camps().filter((t) => t !== this.P[this.pf].team) : this.vivants().filter((i) => i !== this.pf); }
    perdre(i, t) { if (this.tl) { this.tl[t]--; if (!this.tl[t]) this.P.forEach((p, j) => { if (p.team === t) this.enterrer(j); }); return this.tl[t]; } this.l[i]--; if (!this.l[i]) this.enterrer(i); return this.l[i]; }
    enterrer(i) { if (!this.fini[i]) this.fini[i] = ++this.morts; }
    viser(c) {
      if (!this.cibles().includes(c)) return; const v = this.tl ? U.pick(this.vivants().filter((i) => this.P[i].team === c)) : c;
      this.ms = { p: 1, d: this.pf, v, t: this.tl ? c : -1, l: this.perdre(v, c) }; this.ev('boom'); this.phase('coup', T_COUP); this.bout = this.gagne();
      if (!this.bout && !this.vit(this.turn)) this.prendre(this.suivant(this.turn));
    }
    lacher() {
      const v = this.turn, t = this.tl ? this.P[v].team : -1; this.ms = { p: 0, d: -1, v, t, l: this.perdre(v, t) }; this.rv = { m: this.pw, q: this.par }; this.ev('boom'); this.rj = null; this.ty = '';
      this.bout = this.gagne(); this.ns = this.vit(v) || this.bout ? v : this.suivant(v); this.phase('pop', T_POP);
    }
    /* ---------- Challenge rapidité ---------- */
    challenge() { this.ch = { o: U.shuffle([0, 1, 2]), i: 0, s: 'q', sc: {}, w: -1, g: [] }; this.chR = 0; this.question(); this.ev('win'); }
    question() { this.ch.s = 'q'; this.ch.w = -1; this.phase('chal', T_QUESTION); this.bq = this.vivants().filter((i) => this.bot(i) && Math.random() < 0.5).map((i) => [i, U.rnd(5, 11)]); }
    marquer(i) { const c = this.ch; if (i >= 0) c.sc[i] = (c.sc[i] || 0) + 1; c.w = i; c.s = 'r'; this.tm = 3; this.ev(i >= 0 ? 'pick' : 'bad'); }
    suite() {
      const c = this.ch; if (c.s === 'f') { this.ch = null; return this.phase('jeu'); }
      if (++c.i < 3) return this.question();
      const h = Math.max(0, ...Object.values(c.sc)), l = h ? Object.keys(c.sc).map(Number).filter((i) => c.sc[i] === h && this.vit(i)) : [];
      c.g = this.tl ? [...new Set(l.map((i) => this.P[i].team))] : l; for (const x of c.g) { if (this.tl) this.tl[x]++; else this.l[x]++; }
      c.i = 2; c.s = 'f'; this.tm = 5; if (c.g.length) this.ev('win');
    }
    /* ---------- Moteur commun ---------- */
    step(dt) {
      if (this.ph === 'charge') { if (GM.BELEK_MOTS) this.manche(U.pick(this.vivants())); else B.charger(); return; }
      if (this.pa) return;
      const p = this.ph;
      if (p === 'jeu') {
        this.reste -= dt; this.ecoule += dt; this.u = Math.min(4, Math.floor(this.ecoule / USURE));
        if (this.r === this.chR && this.ecoule >= this.chAt && this.reste > 0) return this.challenge();
        if (this.reste <= 0) return this.lacher();
        if (this.bm && this.P[this.turn].type === 'bot') { this.bt -= dt; if (this.bt <= 0) return this.accepter(this.bm); this.ty = this.bt < 1.2 ? this.bm.n.slice(0, Math.ceil(this.bm.n.length * (1 - this.bt / 1.2))) : ''; }
        return;
      }
      const attend = this.un && !this.bout && (p === 'intro' || p === 'pop' || (p === 'chal' && this.ch.s === 'q')); // un seul écran : on prend le temps de se passer l'appareil
      if (!attend) this.tm -= dt;
      if (p === 'vote' && this.tm < T_VOTE - 1.2) { for (const i of this.vo.l.slice()) if (this.vo && this.P[i].type === 'bot') this.voix(i, true); if (!this.vo) return; }
      if (p === 'pouvoir' && this.P[this.pf].type === 'bot' && this.tm < T_POUVOIR - this.bp) return this.viser(U.pick(this.cibles()));
      if (p === 'chal' && this.ch.s === 'q' && !this.un) { const b = this.bq.find(([i, t]) => this.tm < T_QUESTION - t && this.vit(i)); if (b) return this.marquer(b[0]); }
      if (this.tm > 0) return;
      if (p === 'intro') { this.phase('jeu'); this.ev('tock'); }
      else if (p === 'vote') this.clore();
      else if (p === 'pouvoir') this.viser(U.pick(this.cibles()));
      else if (p === 'chal') { if (this.ch.s === 'q') this.marquer(-1); else this.suite(); }
      else if (this.bout) this.finish();
      else if (p === 'coup') this.phase('jeu');
      else if (p === 'pop') this.manche(this.vit(this.ns) ? this.ns : this.vivants()[0]);
    }
    input(i, a) {
      const moi = this.P[i].type === 'human' ? this.P.map((_, j) => j).filter((j) => this.P[j].type === 'human') : [i], p = this.ph, tour = p === 'jeu' && moi.includes(this.turn) && a.n === this.n; // l'écran de l'hôte joue pour tous ceux qui s'y trouvent
      if (a.t === 'pa') { if (this.un) this.pa = !this.pa; return; }
      if (this.pa) return;
      if (a.t === 'm') { if (tour && typeof a.s === 'string') this.proposer(a.s); }
      else if (a.t === 'ty') { if (tour && typeof a.s === 'string') this.ty = U.ligne(a.s, 40); }
      else if (a.t === 'dv') { if (tour && this.rj && this.rj.id === a.id) { this.voter(); if (!this.vo.l.length) this.clore(); } }
      else if (a.t === 'v') { for (const j of moi) this.voix(j, !!a.v); }
      else if (a.t === 'c') { if (p === 'pouvoir' && moi.includes(this.pf)) this.viser(a.c); }
      else if (a.t === 'q') { if (p === 'chal' && this.ch.s === 'q' && moi.length === 1 && this.vit(i) && typeof a.s === 'string' && a.i === this.ch.i && bonne(this.ch.o[this.ch.i], a.s.slice(0, 40))) this.marquer(i); }
      else if (a.t === 'qw') { if (p === 'chal' && this.ch.s === 'q' && a.i === this.ch.i && moi.length > 1 && ((moi.includes(a.w) && this.vit(a.w)) || (a.w === -1 && this.un))) this.marquer(a.w); }
      else if (a.t === 'go') { if (this.un && !this.bout && (p === 'intro' || p === 'pop')) { this.tm = 0; this.step(0); if (this.ph === 'intro' && p === 'intro') this.phase('jeu'); } }
    }
    live() { return true; }
    drop(i) {
      this.enterrer(i); if (this.ph === 'charge') return; if (this.tl && !this.P.some((p) => p.team === this.P[i].team && !p.out)) this.tl[this.P[i].team] = 0;
      if (this.gagne()) { if (!this.bout) { this.rv = this.pw ? { m: this.pw, q: this.par } : null; this.ms = null; } this.finish(); return; }
      if (this.vo) { if (this.vo.by === i) { this.vo = null; this.phase('jeu'); } else { this.vo.l = this.vo.l.filter((j) => j !== i); if (this.vo.l.every((j) => j in this.vo.v)) this.clore(); } }
      if (this.ph === 'pouvoir' && this.pf === i) this.phase('jeu');
      if (this.ph === 'pop' && this.ns === i) this.ns = this.suivant(i);
      if (this.turn === i && this.ph !== 'pop') { this.reste = Math.max(this.reste, this.cfg.delai); this.prendre(this.suivant(i)); }
    }
    finish() {
      if (this.over) return; this.ph = 'over'; this.tm = 0; this.vo = this.ch = null; if (this.pw && !this.rv) this.rv = { m: this.pw, q: this.par };
      this.sc = this.P.map((_, i) => (this.vit(i) ? 1000 + (this.tl ? this.tl[this.P[i].team] : this.l[i]) : this.fini[i]));
      let t; if (this.tl) { const l = this.camps().sort((a, b) => this.tl[b] - this.tl[a]); t = !l.length || (l.length > 1 && this.tl[l[0]] === this.tl[l[1]]) ? 'Égalité' : `${this.teams[l[0]].n} gagnent !`; }
      else { const l = this.vivants().sort((a, b) => this.l[b] - this.l[a]); t = !l.length || (l.length > 1 && this.l[l[0]] === this.l[l[1]]) ? 'Égalité' : `${this.P[l[0]].name} gagne !`; }
      super.finish(t);
    }
    view() {
      const p = this.ph, o = this.vo, c = this.ch;
      return { ph: p, r: this.r, n: this.n, ca: this.ca, us: this.us.slice(0, 60), nu: this.us.length, l: this.l, tl: this.tl, c: this.c, u: this.u, fb: this.fb, rj: this.rj, ty: p === 'jeu' ? this.ty : '', or: this.ordre(), ms: this.ms, pf: this.pf, x: this.max, un: this.un ? 1 : 0, pa: this.pa ? 1 : 0, bo: this.bout ? 1 : 0, tm: U.r1(Math.max(0, this.tm)), rv: p === 'pop' || p === 'over' ? this.rv : null, vo: o ? { w: o.w, by: o.by, l: o.l, v: o.v } : null, ch: c ? { q: c.o[c.i], i: c.i, s: c.s, sc: c.sc, w: c.w, g: c.g } : null };
    }
  }

  Object.assign(B, { QUESTIONS, bonne, trouver, liste, cle, T_VOTE, T_QUESTION, T_POUVOIR });
  GM.engine('belek', {
    create: (c, P) => new G(c, P), dom: true, nocount: true, noscore: true, hud: 'left', hz: 12, rejeu: false,
    keys: 'Tape une réponse puis [Entrée]. Tu peux préparer ton mot avant ton tour',
    keysT: 'Tape une réponse puis [Valider]. Tu peux préparer ton mot avant ton tour',
    outil: { titre: 'Règles', html: () => '📜', clic: () => B.regles() },
    theme: { bg: '#17120e', fg: '#f3e7d3', ac: '#ffb347', panel: 'rgba(42,31,23,.94)', font: "'Nunito',system-ui,sans-serif", gfont: 'Luckiest+Guy&family=Nunito:wght@600;800;900', rad: '10px' },
    client: (C) => B.client(C),
  });
})();
