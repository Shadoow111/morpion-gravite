/* Poker Texas Hold'em sans limite : 52 cartes, blindes qui montent, pots secondaires. Habillage : salle de cartes rouge et noire, dessinée pour ce site. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U;
  const RANG = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'V', 'D', 'R', 'A'], SIGNE = ['♠', '♥', '♦', '♣'];
  /* Du meilleur au moins bon. */
  const MAINS = [['Quinte flush royale', 'As à 10 de la même couleur', [12, 11, 10, 9, 8]], ['Quinte flush', 'Cinq qui se suivent, même couleur', [20, 19, 18, 17, 16]], ['Carré', 'Quatre fois la même valeur', [11, 24, 37, 50, 2]], ['Full', 'Un brelan et une paire', [12, 25, 38, 9, 22]], ['Couleur', 'Cinq cartes du même signe', [51, 48, 46, 43, 40]], ['Quinte', 'Cinq qui se suivent', [7, 19, 31, 43, 3]], ['Brelan', 'Trois fois la même valeur', [10, 23, 36, 5, 14]], ['Double paire', 'Deux paires différentes', [11, 24, 6, 45, 1]], ['Paire', 'Deux fois la même valeur', [12, 25, 8, 30, 41]], ['Carte haute', 'Rien : la plus forte carte compte', [12, 22, 33, 44, 1]]];
  /** Force de la meilleure main parmi 5 à 7 cartes : [catégorie 0..9 (9 = royale), départages…] en un seul nombre. */
  function force(cartes) {
    const n = Array(13).fill(0), parSigne = [[], [], [], []];
    for (const c of cartes) { n[c % 13]++; parSigne[(c / 13) | 0].push(c % 13); }
    const note = (cat, l) => { let s = cat; for (let k = 0; k < 5; k++) s = s * 14 + (l[k] === undefined ? 0 : l[k] + 1); return s; };
    const quinte = (a) => { const s = new Set(a); for (let h = 12; h >= 3; h--) { let ok = true; for (let k = 0; k < 5; k++) if (!s.has((h - k + 13) % 13)) { ok = false; break; } if (ok) return h; } return -1; };
    const couleur = parSigne.find((l) => l.length >= 5);
    if (couleur) { const q = quinte(couleur); if (q >= 0) return note(q === 12 ? 9 : 8, [q]); }
    const groupe = (k) => { const l = []; for (let r = 12; r >= 0; r--) if (n[r] === k) l.push(r); return l; };
    const hautes = (sauf, k) => { const l = []; for (let r = 12; r >= 0 && l.length < k; r--) if (n[r] && !sauf.includes(r)) l.push(r); return l; };
    const car = groupe(4), bre = groupe(3), pai = groupe(2);
    if (car.length) return note(7, [car[0], ...hautes([car[0]], 1)]);
    if (bre.length && (bre.length > 1 || pai.length)) return note(6, [bre[0], Math.max(bre[1] ?? -1, pai[0] ?? -1)]);
    if (couleur) return note(5, couleur.slice().sort((a, b) => b - a).slice(0, 5));
    const q = quinte(cartes.map((c) => c % 13)); if (q >= 0) return note(4, [q]);
    if (bre.length) return note(3, [bre[0], ...hautes([bre[0]], 2)]);
    if (pai.length > 1) return note(2, [pai[0], pai[1], ...hautes([pai[0], pai[1]], 1)]);
    if (pai.length) return note(1, [pai[0], ...hautes([pai[0]], 3)]);
    return note(0, hautes([], 5));
  }
  const categorie = (s) => Math.floor(s / 14 ** 5);
  const nom = (cartes) => MAINS[9 - categorie(force(cartes))][0];

  class G extends GM.Base {
    constructor(c, P) {
      super(c, P);
      this.s = P.map((p) => ({ c: c.stack, b: 0, t: 0, f: true, h: [], agi: false, dit: '' }));
      this.bb = c.blind; this.main = 0; this.d = U.int(0, P.length - 1); this.board = []; this.res = []; this.gagnants = []; this.sc = P.map(() => c.stack);
      this.donner();
    }
    enJeu() { return this.s.map((_, i) => i).filter((i) => !this.s[i].f); }
    assis() { return this.s.map((_, i) => i).filter((i) => this.s[i].c > 0 && !this.P[i].out); }
    apres(i, test) { for (let k = 1; k <= this.s.length; k++) { const j = (i + k) % this.s.length; if (test(j)) return j; } return -1; }
    donner() {
      const l = this.assis();
      if (l.length < 2 || (this.cfg.maxHands && this.main >= this.cfg.maxHands)) { this.turn = -1; return this.finish(); }
      this.main++;
      if (this.main > 1 && (this.main - 1) % this.cfg.every === 0 && this.cfg.mult > 1) { this.bb = Math.min(1e7, Math.round((this.bb * this.cfg.mult) / 2) * 2); this.say(`Les blindes montent : ${this.bb / 2} / ${this.bb}`); this.ev('tock'); }
      this.paquet = U.shuffle(Array.from({ length: 52 }, (_, k) => k)); this.board = []; this.res = []; this.gagnants = []; this.abattage = false; this.rue = 0;
      for (const [i, q] of this.s.entries()) Object.assign(q, { b: 0, t: 0, f: !l.includes(i), h: [], agi: false, dit: '' });
      for (const i of l) this.s[i].h = [this.paquet.pop(), this.paquet.pop()];
      const dedans = (j) => !this.s[j].f;
      this.d = this.apres(this.d, dedans);
      // à deux, le donneur paie la petite blinde et parle en premier
      this.pb = l.length === 2 ? this.d : this.apres(this.d, dedans); this.gb = this.apres(this.pb, dedans);
      this.payer(this.pb, this.bb / 2); this.payer(this.gb, this.bb); this.s[this.pb].dit = 'Petite blinde'; this.s[this.gb].dit = 'Grosse blinde';
      this.cur = this.bb; this.ecart = this.bb; this.ev('pop'); this.suivant(this.gb);
    }
    payer(i, v) { const q = this.s[i]; v = Math.max(0, Math.min(q.c, Math.round(v))); q.c -= v; q.b += v; q.t += v; this.sc[i] = q.c; return v; }
    /** Donne la parole au suivant, ou passe à la suite si tout le monde a parlé. */
    suivant(de) {
      const vivants = this.enJeu(); if (vivants.length < 2) return this.regler();
      const peut = vivants.filter((i) => this.s[i].c > 0);
      const doit = (j) => { const q = this.s[j]; return !q.f && q.c > 0 && (q.b < this.cur || (!q.agi && peut.length > 1)); };
      const j = this.apres(de, doit);
      if (j < 0) { this.turn = -1; this.ph = 'cartes'; this.tm = peut.length > 1 ? 0.9 : 1.5; if (peut.length < 2) this.abattage = true; return; }
      this.ph = 'mise'; this.turn = j; this.tm = this.cfg.turnTime; this.reflexion = U.rnd(0.9, 2.2);
    }
    tirer() {
      if (this.rue === 3) return this.regler();
      this.rue++; const n = this.rue === 1 ? 3 : 1; this.paquet.pop(); for (let k = 0; k < n; k++) this.board.push(this.paquet.pop());
      for (const q of this.s) { q.b = 0; q.agi = false; if (!q.f && q.c > 0) q.dit = ''; }
      this.cur = 0; this.ecart = this.bb; this.ev('tick'); this.suivant(this.d);
    }
    /** Partage le pot, et les pots secondaires quand des joueurs sont à tapis. */
    regler() {
      const vivants = this.enJeu(), seul = vivants.length === 1;
      if (!seul) { this.abattage = true; while (this.board.length < 5) this.board.push(this.paquet.pop()); }
      const notes = {}; if (!seul) for (const i of vivants) notes[i] = force(this.s[i].h.concat(this.board));
      const gains = this.s.map(() => 0); let avant = 0;
      for (const n of [...new Set(this.s.map((q) => q.t).filter((t) => t > 0))].sort((a, b) => a - b)) {
        const parts = this.s.map((q) => Math.max(0, Math.min(q.t, n) - avant)), pot = parts.reduce((a, b) => a + b, 0); avant = n;
        const ayants = vivants.filter((i) => this.s[i].t >= n);
        if (!ayants.length) { parts.forEach((v, i) => (gains[i] += v)); continue; }
        const haut = Math.max(...ayants.map((i) => notes[i] || 0)), g = ayants.filter((i) => (notes[i] || 0) === haut).sort((a, b) => ((a - this.d - 1 + this.s.length) % this.s.length) - ((b - this.d - 1 + this.s.length) % this.s.length));
        g.forEach((i, k) => (gains[i] += Math.floor(pot / g.length) + (k < pot % g.length ? 1 : 0)));
      }
      gains.forEach((v, i) => { const q = this.s[i]; q.c += v; this.sc[i] = q.c; if (v > 0 && !q.f) { this.gagnants.push(i); q.dit = `+${v}`; this.res.push(`${this.P[i].name} remporte ${v}${seul ? '' : ` · ${nom(q.h.concat(this.board))}`}`); } });
      for (const q of this.s) { q.b = 0; q.t = 0; }
      this.turn = -1; this.ph = 'bilan'; this.tm = seul ? 3 : 6.5; this.ev('win');
    }
    miseMax(i) { return this.s[i].b + this.s[i].c; }
    peutRelancer(i) { const q = this.s[i]; return !q.agi && this.miseMax(i) > this.cur && this.enJeu().some((j) => j !== i && this.s[j].c > 0); }
    agir(i, a, v) {
      if (this.over || this.ph !== 'mise' || i !== this.turn) return;
      const q = this.s[i], du = this.cur - q.b;
      if (a === 'f') { if (du <= 0) return this.agir(i, 'c'); q.f = true; q.dit = 'Se couche'; this.ev('tock'); }
      else if (a === 'c') { const p = this.payer(i, du); q.dit = du <= 0 ? 'Parole' : q.c ? `Suit ${p}` : 'Tapis'; this.ev(du > 0 ? 'pop' : 'tick'); }
      else if (a === 'r') {
        if (!this.peutRelancer(i) || !U.num(v)) return;
        const max = this.miseMax(i), t = Math.round(U.clamp(v, Math.min(this.cur + this.ecart, max), max)), plus = t - this.cur, ouverture = this.cur === 0;
        this.payer(i, t - q.b); this.cur = t;
        // une relance complète rouvre les enchères ; un petit tapis ne le fait pas
        if (plus >= this.ecart) { this.ecart = plus; for (const x of this.s) x.agi = false; }
        q.dit = !q.c ? 'Tapis' : ouverture ? `Mise ${t}` : `Relance ${t}`; this.ev(q.c ? 'pick' : 'bad');
      } else return;
      q.agi = true; this.suivant(i);
    }
    input(i, a) { if (a.t === 'a') this.agir(i, a.a, a.v); }
    /** Chances de gagner estimées par le robot : il ne regarde que ses cartes et le tapis. */
    chances(i, essais) {
      const vus = new Set(this.s[i].h.concat(this.board)), reste = []; for (let c = 0; c < 52; c++) if (!vus.has(c)) reste.push(c);
      const n = this.enJeu().length - 1; let g = 0;
      for (let e = 0; e < essais; e++) {
        let k = reste.length; const piocher = () => { const j = Math.floor(Math.random() * k--), c = reste[j]; reste[j] = reste[k]; reste[k] = c; return c; };
        const b = this.board.slice(); while (b.length < 5) b.push(piocher());
        const moi = force(this.s[i].h.concat(b)); let res = 1;
        for (let o = 0; o < n; o++) { const x = force([piocher(), piocher(), ...b]); if (x > moi) { res = 0; break; } if (x === moi) res = 0.5; }
        g += res;
      }
      return g / essais;
    }
    robot(i) {
      const lv = this.cfg.bot, q = this.s[i], du = Math.min(q.c, this.cur - q.b), pot = this.s.reduce((a, x) => a + x.t, 0);
      const p = U.clamp(this.chances(i, [40, 100, 200][lv]) + U.rnd(-1, 1) * [0.15, 0.07, 0.02][lv], 0, 1), rel = p * this.enJeu().length, besoin = du / (pot + du || 1);
      if (rel > 1.55 && Math.random() < 0.6 && this.peutRelancer(i)) { const tapis = rel > 2.2 && Math.random() < 0.15; return this.agir(i, 'r', tapis ? this.miseMax(i) : this.cur + Math.max(this.ecart, pot * U.rnd(0.4, 0.9))); }
      if (du <= 0) return this.agir(i, lv && Math.random() < 0.08 && this.peutRelancer(i) ? 'r' : 'c', this.cur + this.ecart);
      const gros = du > q.c * 0.4;
      if ((p > besoin * [0.7, 1, 1.1][lv] && (!gros || rel > 1.5)) || (du <= this.bb && rel > [0.5, 0.75, 0.85][lv])) return this.agir(i, 'c');
      this.agir(i, 'f');
    }
    step(dt) {
      this.info = `Main ${this.main}${this.cfg.maxHands ? `/${this.cfg.maxHands}` : ''} · blindes ${this.bb / 2}/${this.bb}`;
      this.tm -= dt;
      if (this.ph === 'mise') {
        const i = this.turn;
        if (this.bot(i)) { if ((this.reflexion -= dt) <= 0) this.robot(i); }
        else if (this.tm <= 0) this.agir(i, this.cur > this.s[i].b ? 'f' : 'c');
      } else if (this.tm <= 0) { if (this.ph === 'cartes') this.tirer(); else this.donner(); }
    }
    drop(i) {
      const q = this.s[i], tour = this.turn === i; q.f = true; q.c = 0; this.sc[i] = 0;
      if (this.ph === 'bilan') return;
      if (tour) this.suivant(i); else if (this.enJeu().length < 2) this.regler();
    }
    view(i) {
      const moi = this.s[i], tout = i >= 0 && !!(this.P[i].cheat && this.P[i].cheat.cartes);
      const du = moi ? Math.max(0, this.cur - moi.b) : 0;
      return { ph: this.ph, main: this.main, board: this.board, d: this.d, pb: this.pb, gb: this.gb, bb: this.bb, pot: this.s.reduce((a, q) => a + q.t, 0), tour: this.turn, tm: Math.max(0, Math.ceil(this.tm)), max: this.cfg.turnTime, res: this.res, gagnants: this.gagnants, dans: this.cfg.mult > 1 ? this.cfg.every - ((this.main - 1) % this.cfg.every) : 0,
        s: this.s.map((q, j) => ({ c: q.c, b: q.b, f: q.f ? 1 : 0, dit: q.dit, out: q.c <= 0 && !q.t && !q.h.length ? 1 : 0, h: !q.h.length || (q.f && !tout && j !== i) ? null : j === i || tout || (this.abattage && !q.f) ? q.h : [-1, -1] })),
        moi: moi && moi.h.length ? { du: Math.min(du, moi.c), min: Math.min(this.cur + this.ecart, this.miseMax(i)), max: this.miseMax(i), rel: this.turn === i && this.peutRelancer(i) ? 1 : 0, b: moi.b, c: moi.c, ouvre: this.cur === 0 ? 1 : 0, nom: moi.f ? '' : nom(moi.h.concat(this.board)), cat: moi.f ? -1 : 9 - categorie(force(moi.h.concat(this.board))) } : null };
    }
  }

  const carte = (c, petit) => (c === undefined ? '<i class="pc vide"></i>' : c < 0 ? '<i class="pc dos"></i>' : `<i class="pc s${(c / 13) | 0}${petit ? ' mini' : ''}"><b>${RANG[c % 13]}</b><span>${SIGNE[(c / 13) | 0]}</span></i>`);
  const aide = (cat) => `<aside class="pk-aide"><h4>Les mains, de la plus forte à la plus faible</h4><ol>${MAINS.map(([n, d, ex], k) => `<li class="${k === cat ? 'ici' : ''}"><b>${n}</b><small>${d}</small><div>${ex.map((c) => carte(c, true)).join('')}</div></li>`).join('')}</ol></aside>`;
  GM.engine('poker', {
    create: (c, P) => new G(c, P), dom: true, nocount: true, hud: 'left', perPlayer: true, hz: 6,
    cheats: [['cartes', 'Voir les cartes des autres joueurs']],
    keys: '',
    theme: { bg: '#14151a', fg: '#f4f1ea', ac: '#e0283c', panel: 'rgba(28,29,36,.95)', font: "'Barlow',sans-serif", gfont: 'Barlow:wght@500;700;800', rad: '8px' },
    client(C) {
      const ecran = GM.ecran(C); let mise = 0, cle = '', ouverte = false;
      return {
        draw(c, w, h, g) {
          const barre = C.ui.querySelector('.pk-temps i'); if (barre) barre.style.width = `${(100 * g.tm) / g.max}%`;
          const chrono = C.ui.querySelector('.pk-temps em'); if (chrono) chrono.textContent = `${g.tm} s`;
          const moi = g.moi, monTour = moi && g.tour === C.me, k = `${g.main}.${g.board.length}.${g.tour}.${moi && moi.min}`;
          if (k !== cle) { cle = k; mise = moi ? moi.min : 0; }
          ecran(Object.assign({}, g, { tm: 0, o: ouverte }), () => {
            const n = g.s.length, base = C.me >= 0 ? C.me : 0, etroit = innerWidth < 760;
            const sieges = g.s.map((q, i) => {
              const a = Math.PI / 2 + (((i - base + n) % n) / n) * Math.PI * 2, x = 50 + Math.cos(a) * (etroit ? 39 : 43), y = 50 + Math.sin(a) * 41, P = C.P[i];
              return `<div class="pk-siege${g.tour === i ? ' actif' : ''}${q.f ? ' couche' : ''}${g.gagnants.includes(i) ? ' gagne' : ''}${i === C.me ? ' moi' : ''}" style="left:${x}%;top:${y}%;--c:${P.color}">${q.dit ? `<em>${U.esc(q.dit)}</em>` : ''}<div class="pk-main">${q.h ? q.h.map((v) => carte(v)).join('') : ''}</div><div class="pk-plaque"><span>${U.esc(P.name)}</span><b>${q.out ? 'Éliminé' : q.c}</b>${g.d === i ? '<u>D</u>' : ''}</div>${g.tour === i ? '<div class="pk-temps"><i></i><em></em></div>' : ''}</div>${q.b ? `<div class="pk-jetons" style="left:${50 + Math.cos(a) * 25}%;top:${50 + Math.sin(a) * 22}%">${q.b}</div>` : ''}`;
            }).join('');
            let actions = '';
            if (monTour) {
              const lbl = moi.ouvre ? 'Miser' : 'Relancer à';
              actions = `<div class="pk-actions">${moi.rel ? `<div class="pk-raccourcis">${[['2× blinde', g.bb * 2], ['25 %', moi.b + moi.c * 0.25], ['50 %', moi.b + moi.c * 0.5], ['75 %', moi.b + moi.c * 0.75], ['Tapis', moi.max]].map(([t, v]) => `<button type="button" data-v="${Math.round(U.clamp(v, moi.min, moi.max))}">${t}</button>`).join('')}</div><div class="pk-reglette"><button type="button" data-pas="-1">−</button><input type="range" name="m" min="${moi.min}" max="${moi.max}" step="1"><button type="button" data-pas="1">+</button><output></output></div>` : ''}<div class="pk-gros"><button type="button" data-a="f" ${moi.du ? '' : 'disabled'}>Se coucher</button><button type="button" data-a="c">${moi.du ? (moi.du >= moi.c ? `Tapis ${moi.du}` : `Suivre ${moi.du}`) : 'Parole'}</button>${moi.rel ? `<button type="button" data-a="r" data-l="${lbl}"></button>` : ''}</div></div>`;
            }
            const info = g.ph === 'bilan' ? g.res.map((r) => `<div>${U.esc(r)}</div>`).join('') : moi && moi.nom ? `Ta main : <b>${moi.nom}</b>` : '';
            return `${aide(moi ? moi.cat : -1)}<button type="button" class="pk-q">Mains</button><div class="pk-salle"><div class="pk-table"><div class="pk-centre"><div class="pk-pot">Pot <b>${g.pot}</b></div><div class="pk-board">${[0, 1, 2, 3, 4].map((j) => carte(g.board[j])).join('')}</div><div class="pk-info">${info}</div>${g.dans ? `<small>Blindes en hausse dans ${g.dans} main(s)</small>` : ''}</div>${sieges}</div></div>${actions}`;
          }, (ui) => {
            const soir = ui.querySelector('.soir'); soir.className = `pk${ouverte ? ' aide' : ''}`;
            ui.querySelector('.pk-q').onclick = () => { ouverte = !ouverte; };
            const r = ui.querySelector('.pk-reglette input'), gros = ui.querySelector('[data-a="r"]');
            const montrer = () => { if (!gros) return; mise = U.clamp(mise, g.moi.min, g.moi.max); r.value = mise; ui.querySelector('.pk-reglette output').textContent = mise; gros.textContent = mise >= g.moi.max ? `Tapis ${mise}` : `${gros.dataset.l} ${mise}`; };
            if (r) { r.oninput = () => { mise = +r.value; montrer(); }; ui.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => { mise = +b.dataset.v; montrer(); })); ui.querySelectorAll('[data-pas]').forEach((b) => (b.onclick = () => { mise += b.dataset.pas * g.bb; montrer(); })); montrer(); }
            ui.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => C.send({ t: 'a', a: b.dataset.a, v: mise })));
          });
        },
      };
    },
  });
})();
