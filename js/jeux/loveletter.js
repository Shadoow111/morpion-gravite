/* Love Letter : on pioche une carte, on en joue une, et on fait parvenir sa lettre à la princesse.
   Règles de l'édition à 21 cartes (2019), ou de la première à 16 cartes. Portraits dessinés pour ce site. Habillage : papier à lettres, encre et cire. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U;
  // Identifiants dans l'ordre de force : les deux éditions gardent le même ordre, seuls les chiffres changent.
  const ESP = 0, GAR = 1, PRE = 2, BAR = 3, SER = 4, PRI = 5, CHA = 6, ROI = 7, COM = 8, PSE = 9;
  const NB = { neuve: [2, 6, 2, 2, 2, 2, 2, 1, 1, 1], ancienne: [0, 5, 2, 2, 2, 2, 0, 1, 1, 1] };
  const CARTES = [
    ['Espionne', 'Aucun effet tout de suite. À la fin de la manche, si tu es toujours là et que toi seul as joué ou défaussé une Espionne, tu gagnes un pion Faveur.', '#46506b'],
    ['Garde', 'Choisis un joueur et nomme une carte, sauf le Garde. S’il l’a en main, il est éliminé de la manche.', '#7a5a3c'],
    ['Prêtre', 'Regarde en secret la main d’un autre joueur.', '#5d6f5a'],
    ['Baron', 'Compare en secret ta main avec celle d’un autre joueur. La plus faible est éliminée. À égalité, rien ne se passe.', '#6d3346'],
    ['Servante', 'Jusqu’à ton prochain tour, les cartes des autres ne peuvent pas te viser.', '#3f7f86'],
    ['Prince', 'Choisis un joueur, toi compris : il défausse sa main et en pioche une autre. S’il défausse la Princesse, il est éliminé.', '#3b5a9d'],
    ['Chancelier', 'Pioche deux cartes, garde celle que tu veux parmi les trois, et remets les deux autres sous la pioche.', '#5b4a86'],
    ['Roi', 'Échange ta main avec celle d’un autre joueur.', '#a4752a'],
    ['Comtesse', 'Tu dois la jouer si ton autre carte est le Roi ou le Prince. Sinon, elle n’a aucun effet.', '#8b3f77'],
    ['Princesse', 'Si tu la joues ou la défausses, tu es éliminé de la manche.', '#c2405e'],
  ];
  const VISE = [GAR, PRE, BAR, PRI, ROI], BUT = { neuve: [0, 0, 6, 5, 4, 3, 3], ancienne: [0, 0, 7, 5, 4] };

  class G extends GM.Base {
    constructor(c, P) {
      super(c, P); this.ed = c.edition === 'ancienne' && P.length <= 4 ? 'ancienne' : 'neuve'; this.but = c.goal || BUT[this.ed][P.length] || 3; this.r = 0; this.deb = U.int(0, P.length - 1); this.manche();
    }
    val(c) { return this.ed === 'ancienne' && c >= ROI ? c - 1 : c; }
    manche() {
      this.r++; this.ph = 'jeu'; this.info = `Manche ${this.r} · ${this.but} faveurs pour gagner`; this.pio = U.shuffle(NB[this.ed].flatMap((n, c) => new Array(n).fill(c)));
      this.cote = this.pio.pop(); this.vues = this.active().length === 2 ? this.pio.splice(-3) : []; // à deux, trois cartes sont écartées face visible
      this.m = this.P.map((p) => (p.out ? [] : [this.pio.pop()])); this.el = this.P.map((p) => !!p.out); this.def = this.P.map(() => []); this.abri = this.P.map(() => false); this.sait = this.P.map(() => ({})); this.log = []; this.der = null; this.gain = [];
      if (this.P[this.deb].out) this.deb = this.nextTurn(this.deb); this.ev('tock', 0, 0, { a: 'donne' }); this.tour(this.deb);
    }
    vivants() { return this.P.map((_, i) => i).filter((i) => !this.el[i]); }
    ecrit(t, prive) { this.log.push({ t, p: prive || null }); if (this.log.length > 30) this.log.shift(); }
    n(i) { return this.P[i].name; }
    /** Le tour commence : rien n'est distribué, c'est au joueur de prendre une carte dans la pioche. */
    tour(i) { this.turn = i; this.abri[i] = false; this.pi = true; this.tm = this.cfg.turnTime; this.bt = U.rnd(1.1, 1.7); this.chan = false; }
    piocher(i) { if (this.ph !== 'jeu' || !this.pi || i !== this.turn) return false; this.pi = false; this.m[i].push(this.pio.pop()); this.bt = U.rnd(1.5, 2.9); this.ev('tock', 0, 0, { a: 'pio', i, n: 1 }); return true; }
    /** Pose des cartes devant j, face visible (la k-ième de sa rangée). */
    poser(j, c, son) { this.def[j].push(c); this.ev(son || 'pop', 0, 0, { a: 'pose', i: j, c, k: this.def[j].length - 1 }); }
    suite() {
      if (this.over || this.ph !== 'jeu') return; const l = this.vivants(); if (l.length < 2 || !this.pio.length) return this.fin();
      let j = this.turn; do j = (j + 1) % this.P.length; while (this.el[j]); this.tour(j);
    }
    /** Cartes que i a le droit de jouer. */
    jouables(i) { const m = this.m[i]; return this.pi ? [] : m.includes(COM) && (m.includes(ROI) || m.includes(PRI)) ? [COM] : [...new Set(m)]; }
    cibles(i, c) { return VISE.includes(c) ? this.vivants().filter((j) => (j === i ? c === PRI : !this.abri[j])) : []; }
    sort(j, pourquoi) { if (this.el[j]) return; this.el[j] = true; for (const c of this.m[j]) this.poser(j, c, 'tick'); this.m[j] = []; this.ecrit(`${this.n(j)} est éliminé${pourquoi ? ` : ${pourquoi}` : ''}`); this.ev('bad'); }
    /** La main de j change : ce que les autres en savaient ne vaut plus rien. */
    oublie(j) { this.sait.forEach((s) => { delete s[j]; }); }
    jouer(i, c, j, g) {
      if (this.ph !== 'jeu' || this.chan || i !== this.turn || !this.jouables(i).includes(c)) return false;
      const cb = this.cibles(i, c); if (cb.length) { if (!cb.includes(j)) return false; if (c === GAR && !(Number.isInteger(g) && g !== GAR && g >= 0 && g < 10 && NB[this.ed][g])) return false; } else j = -1;
      this.m[i].splice(this.m[i].indexOf(c), 1); this.poser(i, c); for (const s of this.sait) if (s[i] === c) delete s[i];
      this.der = { q: (this.der ? this.der.q : 0) + 1, i, c, j, g: c === GAR && j >= 0 ? g : -1 }; const N = this.n(i), nom = CARTES[c][0];
      this.ecrit(VISE.includes(c) && j < 0 ? `${N} joue ${nom}, mais tout le monde est protégé` : `${N} joue ${nom}${j >= 0 ? ` sur ${j === i ? 'soi-même' : this.n(j)}` : ''}${c === GAR && j >= 0 ? ` : « ${CARTES[g][0]} ? »` : ''}`);
      if (c === PSE) this.sort(i, 'la Princesse a été jouée'); else if (c === SER) this.abri[i] = true;
      else if (c === CHA && this.pio.length) { let k = 0; for (; k < 2 && this.pio.length; k++) this.m[i].push(this.pio.pop()); this.ev('tock', 0, 0, { a: 'pio', i, n: k }); this.oublie(i); this.chan = true; this.tm = Math.max(this.tm, 20); this.bt = U.rnd(1.2, 2.2); return true; }
      else if (j >= 0) this.effet(i, c, j, g);
      this.suite(); return true;
    }
    effet(i, c, j, g) {
      if (c === GAR) { if (this.m[j][0] === g) this.sort(j, `c’était bien ${CARTES[g][0]}`); else { this.ecrit('Raté'); this.sait[i]['n' + j] = g; } }
      if (c === PRE) { this.sait[i][j] = this.m[j][0]; this.ecrit(`Tu as vu la main de ${this.n(j)} : ${CARTES[this.m[j][0]][0]}`, [i]); }
      if (c === BAR) { const a = this.m[i][0], b = this.m[j][0]; this.ecrit(`Duel : ${this.n(i)} a ${CARTES[a][0]}, ${this.n(j)} a ${CARTES[b][0]}`, [i, j]); if (a === b) { this.ecrit('Égalité, rien ne se passe'); this.sait[i][j] = b; this.sait[j][i] = a; } else this.sort(a < b ? i : j, 'sa carte était la plus faible'); }
      if (c === PRI) { const d = this.m[j][0]; this.oublie(j); if (d === PSE) return this.sort(j, 'la Princesse a été défaussée'); this.poser(j, d); this.ecrit(`${this.n(j)} défausse ${CARTES[d][0]}`); this.ev('tock', 0, 0, { a: 'pio', i: j, n: 1 }); this.m[j] = [this.pio.length ? this.pio.pop() : this.cote]; }
      if (c === ROI) { [this.m[i], this.m[j]] = [this.m[j], this.m[i]]; this.oublie(i); this.oublie(j); this.ev('jump', 0, 0, { a: 'roi', i, j }); this.sait[i][j] = this.m[j][0]; this.sait[j][i] = this.m[i][0]; }
    }
    /** Chancelier : k est gardée, b part tout au fond de la pioche (positions dans la main). */
    ranger(i, k, b) {
      const m = this.m[i]; if (!this.chan || i !== this.turn || !(k in m)) return false; const r = m.map((c, x) => x).filter((x) => x !== k); if (r.length > 1 && !r.includes(b)) return false; if (r.length > 1 && r[0] !== b) r.reverse();
      this.m[i] = [m[k]]; this.pio.unshift(...r.map((x) => m[x])); this.chan = false; this.ev('tock', 0, 0, { a: 'sous', i, n: r.length }); this.ecrit(`${this.n(i)} remet ${r.length} carte${r.length > 1 ? 's' : ''} sous la pioche`); this.suite(); return true;
    }
    fin() {
      const l = this.vivants(); this.ph = 'bilan'; this.tm = 9; this.turn = -1; if (!l.length) { this.gain = []; return; } const mx = Math.max(...l.map((i) => this.m[i][0])); let w = l.length === 1 ? l : l.filter((i) => this.m[i][0] === mx);
      if (w.length > 1 && this.ed === 'ancienne') { const s = w.map((i) => this.def[i].reduce((a, c) => a + this.val(c), 0)), x = Math.max(...s); w = w.filter((_, k) => s[k] === x); }
      const es = this.ed === 'neuve' ? l.filter((i) => this.def[i].includes(ESP)) : []; this.gain = w.map((i) => [i, l.length === 1 ? 'dernier en jeu' : `avec ${CARTES[mx][0]}`]); if (es.length === 1) this.gain.push([es[0], 'faveur de l’Espionne']);
      for (const [i] of this.gain) this.sc[i]++; this.deb = U.pick(w); this.ev('win'); this.ecrit(`Manche pour ${w.map((i) => this.n(i)).join(' et ')}`);
    }
    input(i, a) {
      if (a.t === 'pio') this.piocher(i); else if (a.t === 'j') this.jouer(i, a.c, a.j, a.g); else if (a.t === 'chan') this.ranger(i, a.k, a.b); else if (a.t === 'ok' && this.ph === 'bilan') { this.vu = this.vu || {}; this.vu[i] = 1; if (this.active().every((x) => this.bot(x) || this.vu[x])) this.tm = 0; }
    }
    step(dt) {
      this.tm -= dt; if (this.ph === 'bilan') { if (this.tm <= 0) { this.vu = {}; if (this.sc.some((s) => s >= this.but)) this.finish(); else this.manche(); } return; }
      const i = this.turn, b = this.bot(i); if (b ? (this.bt -= dt) > 0 : this.tm > 0) return; if (b && this.pi) return this.piocher(i); this.piocher(i); if (!b) this.ecrit(`${this.n(i)} : temps écoulé`); this.robot(i, b ? this.cfg.bot : 0);
    }
    /* ---------- Robots ---------- */
    /** Combien d'exemplaires de chaque carte i n'a pas encore vus. */
    reste(i) { const n = NB[this.ed].slice(); for (const d of this.def) for (const c of d) n[c]--; for (const c of this.vues.concat(this.m[i])) n[c]--; return n; }
    robot(i, lv) {
      const m = this.m[i]; if (this.chan) { const o = m.map((c, k) => k).sort((a, b) => m[b] - m[a]), k = lv && m[o[0]] === PSE && this.pio.length > 4 && m[o[1]] !== undefined ? o[1] : o[0], r = o.filter((x) => x !== k); return this.ranger(i, k, r[r.length - 1]); }
      const R = this.reste(i), l = []; for (const c of this.jouables(i)) { const cb = this.cibles(i, c), autre = m[0] === c ? m[1] : m[0]; for (const j of cb.length ? cb : [-1]) l.push(this.note(i, c, j, autre, R, lv)); }
      l.sort((a, b) => b.s - a.s); const x = lv ? l[0] : U.pick(l.filter((e) => e.c !== PSE).length ? l.filter((e) => e.c !== PSE) : l); if (!this.jouer(i, x.c, x.j, x.g)) { const c = this.jouables(i)[0], cb = this.cibles(i, c); this.jouer(i, c, cb[0], PRE); }
    }
    note(i, c, j, autre, R, lv) {
      const s = this.sait[i], su = j >= 0 && lv ? s[j] : undefined, T = R.reduce((a, b) => a + b, 0) || 1; let g = -1, v = 9 - c; // à défaut, on se défait des petites cartes
      const plusFaible = R.reduce((a, n, k) => a + (k < autre ? n : 0), 0) / T, plusForte = R.reduce((a, n, k) => a + (k > autre ? n : 0), 0) / T;
      if (c === PSE) v = -100;
      if (c === GAR && j >= 0) { const p = R.map((n, k) => (k === GAR || s['n' + j] === k ? -1 : n + k * 0.02)); g = su !== undefined && su !== GAR ? su : lv ? p.indexOf(Math.max(...p)) : U.pick(p.map((x, k) => (x > 0 ? k : -1)).filter((k) => k > 0).concat(PRE)); v = su !== undefined && su !== GAR ? 60 : su === GAR ? 1 : 8 + (p[g] / T) * 14; }
      if (c === PRE && j >= 0) v = su !== undefined ? 3 : 8.5;
      if (c === BAR && j >= 0) v = su !== undefined ? (su < autre ? 50 : su === autre ? 4 : -60) : (plusFaible - plusForte) * 20;
      if (c === SER) v = 8 + (autre >= ROI ? 5 : 0);
      if (c === PRI) v = j === i ? (autre === PSE ? -90 : autre < 3 ? 3 : -8) : su === PSE ? 80 : su !== undefined ? su : 5;
      if (c === ROI) v = su !== undefined ? (su - autre) * 3 : autre < 3 ? 5 : -10;
      if (c === CHA) v = 9; if (c === COM) v = 1; if (c === ESP) v = 7;
      return { c, j, g, s: v + Math.random() * (lv === 2 ? 0.6 : 5) + (j >= 0 ? this.sc[j] * 0.7 : 0) };
    }
    drop(i) { if (this.over || this.ph !== 'jeu') return; const tour = i === this.turn; this.chan = tour ? false : this.chan; this.sort(i, 'parti'); if (tour || this.vivants().length < 2) this.suite(); }
    view(i) {
      const f = this.ph === 'bilan', s = i >= 0 ? this.sait[i] : {};
      return { ph: this.ph, r: this.r, a: this.ed === 'ancienne' ? 1 : 0, but: this.but, n: this.pio.length, vu: this.vues, m: i >= 0 ? this.m[i] : [], ok: i === this.turn && !this.chan ? this.jouables(i) : [], ch: this.chan ? 1 : 0, pi: this.pi && this.ph === 'jeu' ? 1 : 0, cb: i === this.turn && !this.chan ? Object.fromEntries(this.jouables(i).map((c) => [c, this.cibles(i, c)])) : {},
        p: this.P.map((_, j) => ({ e: this.el[j] ? 1 : 0, a: this.abri[j] ? 1 : 0, d: this.def[j], n: this.m[j].length, c: f ? this.m[j][0] ?? -1 : s[j] !== undefined && !this.el[j] ? s[j] : -1 })), l: this.log.filter((x) => !x.p || x.p.includes(i)).slice(-7).map((x) => [x.t, x.p ? 1 : 0]), d: this.der, g: f ? this.gain : [], tm: Math.max(0, Math.ceil(this.tm)) };
    }
  }

  /* ---------- Portraits ---------- */
  const PEAU = ['#f1cfae', '#e8bd96', '#c98f63', '#f3d5bb', '#8f5a3a'];
  /** Buste commun ; chaque personnage ajoute sa coiffure et ses attributs. */
  const buste = (fond, peau, habit, derriere, devant) => `<path d="M-40-20h180v120H-40z" fill="${fond}"/><path d="M-40 100V62q90-46 180 0v38z" fill="rgba(0,0,0,.14)"/>${derriere}<path d="M20 80q2-25 22-29h16q20 4 22 29z" fill="${habit}"/><path d="M43 44h14v9q-7 7-14 0z" fill="${U.shade(peau, -0.18)}"/><ellipse cx="50" cy="34" rx="13" ry="15.5" fill="${peau}"/><g fill="#2a1c1a"><circle cx="45" cy="34" r="1.5"/><circle cx="55" cy="34" r="1.5"/></g><path d="M46 42q4 2.500 8 0" fill="none" stroke="#9c4a44" stroke-width="1.6" stroke-linecap="round"/>${devant}`;
  const ART = [
    buste('#8d97b3', PEAU[1], '#262d40', '<path d="M28 80q-4-60 22-62 26 2 22 62z" fill="#1b2030"/>', '<path d="M36 34q2-20 14-20t14 20q-14-9-28 0z" fill="#1b2030"/><path d="M37 38h26v10q-13 8-26 0z" fill="#39435e"/><path d="M66 70l10-24 4 2-9 24z" fill="#d6dbe6"/>'),
    buste('#d8b98d', PEAU[2], '#8a4b2c', '', '<path d="M35 32q0-20 15-20t15 20l-4-4H39z" fill="#b9c0c9"/><path d="M50 12v20" stroke="#7d8691" stroke-width="3"/><path d="M47 6h6v8h-6z" fill="#b5322c"/><path d="M82 80V12" stroke="#6b4526" stroke-width="3.5"/><path d="M76 20l6-14 6 14-6 4z" fill="#d6dbe6"/><path d="M34 62h32" stroke="#e3c56b" stroke-width="3"/>'),
    buste('#b9c7a8', PEAU[3], '#3b3630', '', '<path d="M37 30q1-14 13-14t13 14q-4-7-13-7t-13 7z" fill="#8b8378"/><path d="M42 52l8 8 8-8v-4H42z" fill="#fff"/><path d="M50 60v14M45 65h10" stroke="#e3c56b" stroke-width="2.6"/><path d="M41 33h8v5h-8zM51 33h8v5h-8zM49 35h2" fill="none" stroke="#5a4a3a" stroke-width="1.2"/>'),
    buste('#d3a3aa', PEAU[0], '#5e1d33', '', '<path d="M35 33q-1-19 15-19t15 19q-3-9-8-10-9 4-16 0-4 2-6 10z" fill="#3a2418"/><path d="M43 41q3.500-3 7 0 3.500-3 7 0-3 3.500-7 1-4 2.500-7-1z" fill="#3a2418"/><circle cx="56" cy="34" r="4.5" fill="none" stroke="#e3c56b" stroke-width="1.5"/><path d="M42 52l8 9 8-9 4 8-12 9-12-9z" fill="#f6ead6"/><path d="M60 38v14" stroke="#e3c56b"/>'),
    buste('#a9d3d2', PEAU[4], '#3b7079', '<path d="M34 46q-4-34 16-34t16 34z" fill="#1d1412"/>', '<path d="M36 28q2-15 14-15t14 15q-14-7-28 0z" fill="#fff"/><path d="M34 27q16-9 32 0" fill="none" stroke="#c7dfe0" stroke-width="3"/><path d="M38 60h24v20H38z" fill="#fff"/><path d="M40 54l10 6 10-6" fill="none" stroke="#fff" stroke-width="4"/>'),
    buste('#a9bfe6', PEAU[0], '#27488c', '', '<path d="M35 34q-3-21 16-21 15 1 14 20-3-9-10-11-8 6-20 12z" fill="#d6a24a"/><path d="M39 16l3-9 5 6 4-8 4 8 5-6 3 9z" fill="#f2c94c" stroke="#a87a1e" stroke-width="1"/><path d="M30 60l20 20 20-20" fill="none" stroke="#e8433f" stroke-width="5"/><circle cx="62" cy="64" r="4" fill="#f2c94c"/>'),
    buste('#c3b7e0', PEAU[1], '#43346d', '', '<path d="M34 25h32l-3-12H37z" fill="#2c2148"/><path d="M30 25h40v4H30z" fill="#2c2148"/><path d="M38 40q0 24 12 26 12-2 12-26-6 6-12 5-6 1-12-5z" fill="#d9d4cc"/><path d="M66 62h20v12H66z" fill="#f6ead6" transform="rotate(-14 76 68)"/><path d="M69 65l13-3M70 69l13-3" stroke="#7c6a55" stroke-width="1.3"/>'),
    buste('#ecd08f', PEAU[3], '#8c2430', '', '<path d="M36 38q0 22 14 24 14-2 14-24-5 7-14 6-9 1-14-6z" fill="#7a4a28"/><path d="M34 22l-1-15 9 7 8-11 8 11 9-7-1 15z" fill="#f2c94c" stroke="#a87a1e" stroke-width="1.5"/><circle cx="50" cy="16" r="2.5" fill="#e8433f"/><path d="M22 74q28-16 56 0v6H22z" fill="#fff"/><g fill="#2a1c1a"><circle cx="34" cy="73" r="1.6"/><circle cx="50" cy="70" r="1.6"/><circle cx="66" cy="73" r="1.6"/></g>'),
    buste('#e4b6d8', PEAU[0], '#6f2b60', '<path d="M31 50q-8-42 19-43 27 1 19 43z" fill="#efe9e4"/>', '<path d="M36 31q1-17 14-17t14 17q-5-9-14-9t-14 9z" fill="#efe9e4"/><circle cx="60" cy="40" r="1.2" fill="#2a1c1a"/><path d="M38 54q12 9 24 0" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="1 4" stroke-linecap="round"/><path d="M68 78l-4-22 22-10 4 20z" fill="#f7d8ea"/><path d="M68 78l4-26M68 78l11-29M68 78l18-24" stroke="#b36a9e" stroke-width="1.3"/>'),
    buste('#f6bccb', PEAU[3], '#d14f72', '<path d="M30 66q-7-54 20-55 27 1 20 55z" fill="#b8562c"/>', '<path d="M36 33q0-18 14-18t14 18q-6-3-9-9-7 8-19 9z" fill="#b8562c"/><path d="M40 16l3-7 4 5 3-7 3 7 4-5 3 7q-10-4-20 0z" fill="#f2c94c" stroke="#a87a1e" stroke-width="1"/><path d="M37 70h26v-14H37z" fill="#fff8ec"/><path d="M37 56l13 9 13-9" fill="none" stroke="#c9a98a" stroke-width="1.5"/><circle cx="50" cy="65" r="3.5" fill="#b3202e"/>'),
  ];
  GM.LoveLetter = { cartes: CARTES };

  GM.engine('loveletter', {
    create: (c, P) => new G(c, P), dom: true, perPlayer: true, nocount: true, hud: 'left', hz: 8, fixedOrder: true,
    keys: 'À ton tour : clique sur la pioche, puis sur la carte à jouer, puis sur un joueur si la carte vise quelqu’un',
    theme: { bg: '#e9d3cc', fg: '#2a2140', ac: '#b3202e', panel: 'rgba(255,250,240,.96)', font: "'Cormorant Garamond',serif", gfont: 'Cormorant+Garamond:wght@600;700', rad: '6px' },
    client(C) {
      const ecran = GM.ecran(C), e = U.esc; let sel = -1, cible = -1, garde = -1, tour = '', liste = false;
      const jeu = () => C.snap && C.snap.g, val = (g, c) => (g.a && c >= ROI ? c - 1 : c), nom = (i) => `<b class="ll-n" style="--c:${C.P[i].color}">${e(C.name(i))}</b>`;
      const art = (c) => `<svg viewBox="-12 -5 124 80" preserveAspectRatio="xMidYMin slice" aria-hidden="true">${ART[c]}</svg>`;
      const carte = (g, c, cls, att) => `<${att ? 'button type="button"' : 'div'} class="ll-c ${cls || ''}" style="--k:${CARTES[c][2]}" ${att || ''}><span class="ll-t"><i>${val(g, c)}</i>${CARTES[c][0]}</span>${art(c)}<span class="ll-x">${CARTES[c][1]}</span></${att ? 'button' : 'div'}>`;
      /** Petite carte posée sur la table. */
      const mini = (g, c) => `<span class="ll-q" style="--k:${CARTES[c][2]}" title="${val(g, c)} · ${CARTES[c][0]}"><i>${val(g, c)}</i>${art(c)}<em>${CARTES[c][0]}</em></span>`;
      const dos = '<span class="ll-dos" aria-hidden="true"></span>', tas = (g, i) => `<span class="ll-ds" data-ds="${i}">${g.p[i].d.map((c) => mini(g, c)).join('')}</span>`;
      function choisir(c) { const g = jeu(); if (!g || !g.ok.includes(c)) return; sel = sel === c ? -1 : c; cible = garde = -1; C.sfx('tick'); peindre(); }
      function viser(j) { const g = jeu(); if (sel < 0 || !(g.cb[sel] || []).includes(j)) return; cible = j; if (sel === GAR) peindre(); else envoyer(); }
      function envoyer() { C.send({ t: 'j', c: sel, j: cible, g: garde }); sel = cible = garde = -1; peindre(); }
      function consigne(g, moi) {
        if (g.ph === 'bilan') return g.g.length ? g.g.map(([i, t]) => `${nom(i)} : +1 faveur, ${t}`).join('<br>') : 'Manche nulle';
        if (!moi) return `${nom(C.snap.tu)} ${g.pi ? 'pioche' : 'réfléchit'}…`; if (g.pi) return 'À toi : pioche une carte';
        if (g.ch) return sel < 0 ? (g.m.length > 2 ? 'Chancelier : choisis la carte que tu gardes' : 'Chancelier : choisis la carte que tu gardes, l’autre part sous la pioche') : 'Et maintenant, celle qui part tout au fond de la pioche';
        if (sel < 0) return g.ok.length === 1 && g.m.length > 1 && g.ok[0] === COM ? 'Tu dois jouer la Comtesse' : 'Choisis la carte à jouer'; const cb = g.cb[sel] || [];
        if (!cb.length) return `${VISE.includes(sel) ? 'Tout le monde est protégé : la carte sera jouée sans effet. ' : ''}<button type="button" class="go" data-a="jouer">Jouer ${CARTES[sel][0]}</button>`;
        return cible < 0 ? `${CARTES[sel][0]} : choisis un joueur` : `Quelle carte a ${nom(cible)} ?`;
      }
      function peindre() {
        const g = jeu(); if (!g) return false; const moi = C.me >= 0 && C.snap.tu === C.me && !C.snap.ov, t = `${g.r}.${C.snap.tu}.${g.ch}.${g.n}.${g.ph}`; if (t !== tour) { tour = t; sel = cible = garde = -1; }
        return ecran([g.ph, g.r, g.n, g.m, g.ok, g.ch, g.pi, g.p, g.l, g.g, C.snap.tu, C.snap.sc, !!C.snap.ov, sel, cible, liste], () => {
          const cb = moi && sel >= 0 && !g.ch ? g.cb[sel] || [] : [], n = C.P.length, autres = []; for (let k = 1; k <= n; k++) { const i = (Math.max(0, C.me) + k) % n; if (i !== C.me) autres.push(i); } // dans l'ordre du tour, en partant de ma gauche
          const plaque = (i) => { const q = g.p[i], v = cb.includes(i); return `<${v ? 'button type="button"' : 'div'} class="ll-pq ${q.e ? 'ko' : ''} ${i === C.snap.tu ? 'tour' : ''} ${v ? 'vise' : ''} ${cible === i ? 'pris' : ''}" ${v ? `data-j="${i}"` : ''}>${nom(i)}<span class="ll-f" title="Faveurs">${'<u></u>'.repeat(Math.min(C.snap.sc[i], 9))}</span>${q.e ? '<em>éliminé</em>' : q.a ? '<em class="ab">protégé</em>' : ''}</${v ? 'button' : 'div'}>`; };
          const joueurs = autres.map((i, k) => { const q = g.p[i]; return `<div class="ll-j p${autres.length}${k} ${q.e ? 'ko' : ''}" data-i="${i}"><div class="ll-h">${plaque(i)}<span class="ll-m">${q.e ? '' : q.c >= 0 ? mini(g, q.c) : dos.repeat(q.n)}</span></div>${tas(g, i)}</div>`; }).join('');
          const deviner = moi && sel === GAR && cible >= 0 ? `<div class="ll-dev">${CARTES.map((c, k) => (k === GAR || !NB[g.a ? 'ancienne' : 'neuve'][k] ? '' : `<button type="button" data-g="${k}" style="--k:${c[2]}"><i>${val(g, k)}</i>${c[0]}</button>`)).join('')}</div>` : '';
          const main = C.me < 0 ? '' : g.m.length ? `<div class="ll-main n${g.m.length}">${g.m.map((c, k) => carte(g, c, `${g.ch ? (sel === k ? 'on' : '') : sel === c && g.m.indexOf(c) === k ? 'on' : ''} ${moi && !g.ch && !g.pi && !g.ok.includes(c) ? 'non' : ''}`, moi && !g.pi ? (g.ch ? `data-k="${k}"` : `data-c="${c}"`) : '')).join('')}</div>` : '<p class="ll-att">Tu es éliminé de cette manche. À la suivante !</p>';
          const aide = liste ? `<div class="ll-liste"><button type="button" class="ll-ferme" data-a="liste">Fermer</button>${CARTES.map((c, k) => { const nb = NB[g.a ? 'ancienne' : 'neuve'][k]; return nb ? `<div style="--k:${c[2]}"><i>${val(g, k)}</i><p><b>${c[0]}</b> <small>× ${nb}</small><br>${c[1]}</p></div>` : ''; }).join('')}</div>` : '';
          const pile = g.n ? `<${moi && g.pi ? 'button type="button" data-a="pio" aria-label="Piocher une carte"' : 'span'} class="ll-pile ${moi && g.pi ? 'prend' : ''}" style="--n:${Math.min(10, g.n)}">${dos}</${moi && g.pi ? 'button' : 'span'}>` : '<span class="ll-pile vide"></span>';
          return `<div class="ll"><div class="ll-table t${autres.length}"><div class="ll-nappe"></div>${joueurs}<div class="ll-cen">${pile}<small>${g.n} carte${g.n > 1 ? 's' : ''}</small></div>${g.vu.length ? `<div class="ll-ec"><span class="ll-ds">${g.vu.map((c) => mini(g, c)).join('')}</span><small>écartées</small></div>` : ''}${C.me >= 0 ? `<div class="ll-dm">${tas(g, C.me)}</div>` : ''}</div>
            <div class="ll-bas"><ul class="ll-log">${g.l.map(([x, p]) => `<li class="${p ? 'sec' : ''}">${e(x)}</li>`).join('')}</ul><div class="ll-jeu"><p class="ll-msg" role="status"><span>${consigne(g, moi)}</span> <em class="ll-tm"></em></p>${deviner}${main}</div><div class="ll-coin">${C.me >= 0 ? plaque(C.me) : ''}<button type="button" class="ll-aide" data-a="liste">Toutes les cartes</button></div></div>${aide}</div>`;
        }, (ui) => {
          ui.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => choisir(+b.dataset.c))); ui.querySelectorAll('[data-j]').forEach((b) => (b.onclick = () => viser(+b.dataset.j))); ui.querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => { garde = +b.dataset.g; envoyer(); }));
          ui.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { const k = +b.dataset.k, n = jeu().m.length; if (sel < 0 && n > 2) { sel = k; peindre(); } else if (sel < 0) C.send({ t: 'chan', k, b: 1 - k }); else if (k === sel) { sel = -1; peindre(); } else C.send({ t: 'chan', k: sel, b: k }); }));
          ui.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => { const a = b.dataset.a; if (a === 'jouer') envoyer(); else if (a === 'pio') { b.disabled = true; C.send({ t: 'pio' }); } else { liste = !liste; peindre(); } }));
          vols.forEach((v) => v.cacher && v.cacher());
        });
      }

      /* ----- Cartes qui bougent : une couche au-dessus de la table, que le redessin ne touche pas ----- */
      const couche = document.createElement('div'); couche.className = 'll-vol'; couche.setAttribute('aria-hidden', 'true'); C.ui.after(couche);
      const calme = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, vols = new Set(); let file = [], libre = 0;
      const q1 = (s) => C.ui.querySelector(s), rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width ? r : null; };
      const pile = () => rect(q1('.ll-pile')), mainDe = (i) => (i === C.me ? rect(q1('.ll-main')) || rect(q1('.ll-coin')) : rect(q1(`[data-i="${i}"] .ll-m > *`)) || rect(q1(`[data-i="${i}"] .ll-pq`)));
      /** Fait voler un dessin en passant par des étapes [rectangle, fraction du temps, autres styles]. but : ce qui reste caché jusqu'à l'arrivée. */
      function voler(html, etapes, ms, retard, but) {
        const f = etapes[etapes.length - 1][0], el = document.createElement('div'); el.innerHTML = html; el.style.cssText = `left:${f.left}px;top:${f.top}px;width:${f.width}px;height:${f.height}px;--w:${f.width}px`; couche.append(el);
        const v = { cacher: but && (() => { const b = but(); if (b) b.style.visibility = 'hidden'; }) }; vols.add(v); if (v.cacher) v.cacher();
        const fin = () => { if (!vols.delete(v)) return; el.remove(); const b = but && but(); if (b) { b.style.visibility = ''; if (b.classList.contains('ll-c')) b.animate([{ transform: 'rotateY(90deg)' }, { transform: 'none' }], { duration: 230, easing: 'ease-out' }); } };
        el.animate(etapes.map(([r, o, st]) => Object.assign({ offset: o, transform: `translate(${r.left + r.width / 2 - f.left - f.width / 2}px,${r.top + r.height / 2 - f.top - f.height / 2}px) scale(${r.width / f.width})`, easing: 'cubic-bezier(.35,.1,.25,1)' }, st)), { duration: ms, delay: retard, fill: 'both' }).onfinish = fin; setTimeout(fin, ms + retard + 400);
      }
      /** Avant le redessin : d'où partent les cartes. Après : où elles arrivent. */
      function depart(x) { x.de = x.a === 'pose' ? (x.i === C.me && (rect(q1(`.ll-main [data-c="${x.c}"]`)) || rect(q1('.ll-main .ll-c')))) || mainDe(x.i) : x.a === 'sous' || x.a === 'roi' ? mainDe(x.i) : pile(); if (x.a === 'roi') x.vers = mainDe(x.j); }
      function arrivee(x, g) {
        const t = performance.now(), d = Math.min(1600, Math.max(0, libre - t)), P = pile(); if (!x.de || !P) return;
        if (x.a === 'pio') for (let k = 0; k < x.n; k++) { const moi = x.i === C.me, but = moi ? () => { const l = C.ui.querySelectorAll('.ll-main > .ll-c'); return l[l.length - x.n + k]; } : null, r = moi ? rect(but()) : mainDe(x.i); if (r) voler(dos, [[P, 0], [moi ? r : { left: r.left, top: r.top, width: Math.max(24, r.width), height: Math.max(33, r.height) }, 1]], 520, d + k * 170, but); libre = t + d + k * 170 + 420; }
        if (x.a === 'pose') {
          const but = () => { const l = C.ui.querySelectorAll(`[data-ds="${x.i}"] > .ll-q`); return l[x.k]; }, r = rect(but()); if (!r) return; const w = Math.min(innerWidth * 0.24, 118), h = (w * r.height) / r.width, m = { left: r.left + r.width / 2 - w / 2 + (P.left + P.width / 2 - r.left - r.width / 2) * 0.35, top: r.top + r.height / 2 - h / 2 + (P.top + P.height / 2 - r.top - r.height / 2) * 0.35, width: w, height: h };
          voler(mini(g, x.c), [[Object.assign({}, { left: x.de.left, top: x.de.top, width: x.de.width, height: x.de.height }), 0], [m, 0.35], [m, 0.72], [r, 1]], 1150, d, but); libre = t + d + 900;
        }
        if (x.a === 'sous') { // la carte longe la pioche puis glisse dessous
          const c = { left: P.left - P.width, top: P.top + 5, width: P.width, height: P.height }, s = { left: P.left, top: P.top + 5, width: P.width, height: P.height }; for (let k = 0; k < x.n; k++) voler(dos, [[x.de, 0, { clipPath: 'inset(0 0 0 0)' }], [c, 0.55, { clipPath: 'inset(0 0 0 0)' }], [s, 1, { clipPath: 'inset(0 100% 0 0)' }]], 900, d + k * 320); libre = t + d + x.n * 320 + 500;
        }
        if (x.a === 'roi' && x.vers) { const z = (r) => ({ left: r.left, top: r.top, width: Math.min(r.width, 70), height: Math.min(r.height, 96) }); voler(dos, [[z(x.de), 0], [z(x.vers), 1]], 700, d); voler(dos, [[z(x.vers), 0], [z(x.de), 1]], 700, d); libre = t + d + 600; }
        if (x.a === 'donne') { let k = 0; C.P.forEach((_, i) => { const moi = i === C.me, but = moi ? () => q1('.ll-main > .ll-c') : null, r = moi ? rect(but()) : mainDe(i); if (r && !g.p[i].e) voler(dos, [[P, 0], [r, 1]], 480, 130 * k++, but); }); libre = t + 130 * k + 400; }
      }
      return {
        fx(ev) { if (ev.d && ev.d.a && !calme && !document.hidden) file.push(Object.assign({}, ev.d)); },
        close() { couche.remove(); vols.clear(); },
        draw(c, w, h, g) { const l = file; file = []; for (const x of l) depart(x); peindre(); for (const x of l) arrivee(x, g); const t = q1('.ll-tm'); if (t) t.textContent = `${g.tm} s`; },
      };
    },
  });
})();
