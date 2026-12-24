/* Mastermind : retrouver un code de couleurs. Chacun a son plateau, tout le monde cherche le même code en même temps.
   Le code vient du jeu, ou d'un joueur (mode « maitre »). Habillage : boîte de jeu des années 70. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U;
  const COUL = [['rouge', '#e2382f'], ['bleu', '#2f6fde'], ['jaune', '#f6c928'], ['vert', '#2f9e57'], ['violet', '#8a4fc9'], ['orange', '#f2842a'], ['blanc', '#f7f4ec'], ['turquoise', '#35bfc4']];
  /** [bien placées, bonnes couleurs mal placées] */
  const juge = (code, e) => { let n = 0, b = 0; const r = new Array(8).fill(0), s = new Array(8).fill(0); for (let k = 0; k < code.length; k++) if (code[k] === e[k]) n++; else { r[code[k]]++; s[e[k]]++; } for (let k = 0; k < 8; k++) b += Math.min(r[k], s[k]); return [n, b]; };
  const PREMIER = 3;

  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.maitre = c.mode === 'maitre' && P.length > 1; this.auteur = -1; this.faits = P.map(() => 0); this.der = U.int(0, P.length - 1); this.r = 0; this.trouves = 0; this.next(); }
    total() { return this.maitre ? this.r + this.active().reduce((s, i) => s + Math.max(0, this.cfg.tours - this.faits[i]), 0) : this.cfg.mode === 'maitre' ? this.cfg.tours : this.cfg.rounds; }
    titre() { this.info = `Code ${this.r}/${this.total()}`; }
    next() {
      this.n = this.cfg.cases; this.k = Math.max(this.cfg.couleurs, this.cfg.doublons ? 2 : this.n); this.max = this.cfg.essais; this.dbl = this.cfg.doublons; this.s = null; this.q = this.P.map(() => ({ l: [], f: 0, bt: 0 })); this.rang = 0;
      if (!this.maitre) { if (this.r >= this.total()) return this.finish(); this.r++; this.titre(); this.poser(this.hasard()); return; }
      let a = this.der, t = 0; do { a = this.nextTurn(a); t++; } while (a >= 0 && this.faits[a] >= this.cfg.tours && t <= this.P.length); if (a < 0 || this.faits[a] >= this.cfg.tours) return this.finish();
      this.r++; this.faits[a]++; this.auteur = this.der = this.turn = a; this.ph = 'choix'; this.tm = 45; this.bt = U.rnd(2, 4); this.titre();
    }
    hasard() { return this.dbl ? Array.from({ length: this.n }, () => U.int(0, this.k - 1)) : U.shuffle(Array.from({ length: this.k }, (_, i) => i)).slice(0, this.n); }
    /** Le code est caché sous le volet : tout le monde cherche. */
    poser(code) {
      this.s = code; this.ph = 'jeu'; this.turn = -1; this.tm = this.cfg.time; this.ev('jump');
      // Codes que les robots envisagent : tous s'il y en a peu, sinon un échantillon
      const T = this.k ** this.n, l = []; if (T <= 4096) for (let x = 0; x < T; x++) { const e = []; for (let y = x, j = 0; j < this.n; j++) { e.push(y % this.k); y = Math.floor(y / this.k); } if (this.dbl || new Set(e).size === this.n) l.push(e); } else { for (let j = 0; j < 4000; j++) l.push(this.hasard()); l.push(code); }
      this.pool = l; this.q.forEach((x, i) => { x.bt = this.delai(i); });
    }
    delai(i) { return U.rnd(0.7, 1.3) * [17, 12, 8][this.lvl(i)]; }
    cherche(i) { return i !== this.auteur && !this.P[i].out; }
    code(c) { return Array.isArray(c) && c.length === this.n && c.every((x) => Number.isInteger(x) && x >= 0 && x < this.k) ? c.slice() : null; }
    input(i, a) {
      if (a.t === 'code' && this.ph === 'choix' && i === this.auteur) { const c = this.code(a.c); if (c && (this.dbl || new Set(c).size === c.length)) this.poser(c); }
      if (a.t === 'e' && this.ph === 'jeu' && this.cherche(i) && !this.q[i].f) { const c = this.code(a.c); if (c) this.essai(i, c); }
    }
    essai(i, c) {
      const x = this.q[i], [n, b] = juge(this.s, c); x.l.push([c, n, b]); this.ev('tock');
      if (n === this.n) { x.f = ++this.rang; this.trouves++; const p = this.max - x.l.length + 1 + (x.f === 1 && this.P.length > 1 ? PREMIER : 0); this.sc[i] += p; this.ev('pick'); this.say(`${this.P[i].name} trouve le code en ${x.l.length} essai${x.l.length > 1 ? 's' : ''} : +${p}`); if (x.f === 1) this.tm = Math.min(this.tm, 60); } else if (x.l.length >= this.max) x.f = -1;
      this.fini();
    }
    fini() { if (this.ph === 'jeu' && this.q.every((x, i) => x.f || !this.cherche(i))) this.fin(); }
    fin() {
      const l = this.q.filter((x, i) => this.cherche(i)); this.ph = 'fin'; this.tm = 7; this.gain = 0;
      if (this.auteur >= 0 && l.length) { this.gain = Math.round(l.reduce((s, x) => s + (x.f > 0 ? x.l.length : this.max), 0) / l.length); this.sc[this.auteur] += this.gain; }
      this.ev(this.rang ? 'win' : 'bad');
    }
    /** Essai d'un robot : un code compatible avec les réponses dont il se souvient. */
    devine(i) { const L = this.q[i].l, lv = this.cfg.bot, su = L.filter((_, j) => lv === 2 || Math.random() < (lv ? 0.88 : 0.6)), l = this.pool.filter((c) => su.every((e) => { const [n, b] = juge(c, e[0]); return n === e[1] && b === e[2]; })); return U.pick(l.length ? l : this.pool); }
    step(dt) {
      this.tm -= dt; if (this.ph === 'fin') { if (this.tm <= 0) this.next(); return; }
      if (this.ph === 'choix') { const b = this.bot(this.auteur); if (b ? (this.bt -= dt) <= 0 : this.tm <= 0) { if (!b) this.say(`${this.P[this.auteur].name} n’a rien choisi : code au hasard`); this.poser(this.hasard()); } return; }
      for (let i = 0; i < this.q.length && this.ph === 'jeu'; i++) { const x = this.q[i]; if (this.cherche(i) && !x.f && this.bot(i) && (x.bt -= dt) <= 0) { x.bt = this.delai(i); this.essai(i, this.devine(i).slice()); } }
      if (this.ph === 'jeu' && this.tm <= 0) { this.say('Temps écoulé !'); this.fin(); }
    }
    live() { this.titre(); return true; } // nouvelle taille ou nouveaux essais : à partir du code suivant
    drop(i) { if (this.active().length < 2 && this.P.length > 1) return; if (this.ph === 'choix' && i === this.auteur) { this.next(); return; } this.fini(); this.titre(); }
    finish(t, low) { super.finish(t || (this.P.length === 1 ? `${this.trouves} code${this.trouves > 1 ? 's' : ''} trouvé${this.trouves > 1 ? 's' : ''} sur ${this.total()}` : null), low); }
    view(i) {
      const f = this.ph === 'fin', moi = i >= 0 ? this.q[i] : null, tout = f || (i >= 0 && (i === this.auteur || moi.f !== 0)); // qui a fini voit les plateaux des autres
      return { ph: this.ph, r: this.r, n: this.n, k: this.k, x: this.max, d: this.dbl ? 1 : 0, a: this.auteur, g: f ? this.gain : 0, s: this.s && tout ? this.s : null, tm: Math.max(0, Math.ceil(this.tm)), b: this.q.map((x, j) => (this.cherche(j) ? { f: x.f, l: x.l.map((e) => [tout || j === i ? e[0] : null, e[1], e[2]]) } : null)) };
    }
  }

  GM.engine('mastermind', {
    create: (c, P) => new G(c, P), dom: true, perPlayer: true, nocount: true, hud: 'left', hz: 6,
    keysT: 'Touche une couleur pour remplir la case, puis « Valider »',
    keys: '[1] à [8] ou clic : couleur. [Retour] : effacer. [Entrée] : valider',
    theme: { bg: '#e6d3ae', fg: '#2c1c12', ac: '#d1402f', panel: 'rgba(255,248,232,.94)', font: "'Bowlby One',sans-serif", gfont: 'Bowlby+One', rad: '10px' },
    client(C) {
      const ecran = GM.ecran(C); let cur = [], cible = -1, cle = '', envoi = '';
      const e = U.esc, jeu = () => C.snap && C.snap.g, nom = (i) => `<b style="--c:${C.P[i].color}">${e(C.name(i))}</b>`;
      /** Ce que je peux faire : composer le code, proposer un essai, ou rien. */
      const role = (g) => (!g || C.me < 0 || C.snap.ov ? '' : g.ph === 'choix' && g.a === C.me ? 'code' : g.ph === 'jeu' && g.b[C.me] && !g.b[C.me].f ? 'e' : '');
      const neuf = (g) => { const k = `${g.r}.${g.ph}.${g.b[C.me] ? g.b[C.me].l.length : 0}.${g.n}`; if (k !== cle) { cle = k; cur = new Array(g.n).fill(-1); cible = -1; } };
      const pret = (g) => cur.length === g.n && cur.every((x) => x >= 0) && (role(g) !== 'code' || g.d || new Set(cur).size === g.n);
      const pose = (c) => { const g = jeu(); if (!role(g) || c >= g.k || cur.length !== g.n) return; const j = cible >= 0 ? cible : cur.indexOf(-1); if (j < 0) return; cur[j] = c; cible = -1; C.sfx('tock'); peindre(); };
      const vide = (j) => { if (!role(jeu())) return; if (j === undefined) { j = cur.length - 1; while (j >= 0 && cur[j] < 0) j--; if (j < 0) return; } if (cur[j] >= 0) cur[j] = -1; cible = j; peindre(); };
      const valide = () => { const g = jeu(), t = role(g); if (!t || !pret(g) || envoi === cle) return; envoi = cle; C.send({ t, c: cur.slice() }); };
      const pion = (c, x) => (c >= 0 ? `<i class="mm-p" style="--k:${COUL[c][1]}" ${x || ''}>${c + 1}</i>` : `<i class="mm-p trou" ${x || ''}></i>`);
      const fiches = (g, n, b) => `<span class="mm-f${g.n <= 4 ? ' f2' : ''}" role="img" aria-label="${n} bien placée${n > 1 ? 's' : ''}, ${b} mal placée${b > 1 ? 's' : ''}">${Array.from({ length: g.n }, (_, j) => `<u class="${j < n ? 'n' : j < n + b ? 'b' : ''}"></u>`).join('')}</span>`;
      const saisie = (g) => `<div class="mm-l ici"><span class="mm-c">${cur.map((c, j) => `<button type="button" data-j="${j}" class="${j === (cible >= 0 ? cible : cur.indexOf(-1)) ? 'vise' : ''}" aria-label="Case ${j + 1} : ${c >= 0 ? COUL[c][0] : 'vide'}">${pion(c)}</button>`).join('')}</span></div>`;
      const outils = (g) => `<div class="mm-pal">${COUL.slice(0, g.k).map(([n], c) => `<button type="button" data-c="${c}" aria-label="${n}">${pion(c)}</button>`).join('')}</div><div class="mm-act"><button type="button" data-a="eff" ${cur.some((x) => x >= 0) ? '' : 'disabled'}>Effacer</button>${role(g) === 'code' ? '<button type="button" data-a="alea">Au hasard</button>' : ''}<button type="button" class="go" data-a="ok" ${pret(g) ? '' : 'disabled'}>Valider</button></div>`;
      const LEG = '<p class="mm-leg"><u class="n"></u> bien placée <u class="b"></u> bonne couleur, mauvaise place</p>';
      function peindre() {
        const g = jeu(); if (!g) return; neuf(g); const t = role(g), chrono = `<em class="mm-tm">${g.tm} s</em>`;
        ecran([g.r, g.ph, g.b, g.s, g.n, g.k, cur, cible, t, !!C.snap.ov], () => {
          if (g.ph === 'choix') return `<div class="mm mm-seul"><p class="mm-msg">${t ? 'Compose le code secret' : `${nom(g.a)} compose un code secret…`} ${chrono}</p>${t ? `${saisie(g)}${outils(g)}<p class="mm-leg">${g.d ? 'Une couleur peut servir plusieurs fois.' : 'Chaque couleur ne sert qu’une fois.'} Plus ils cherchent longtemps, plus tu marques.</p>` : ''}</div>`;
          const moi = C.me >= 0 ? g.b[C.me] : null, trouve = g.b.filter((x) => x && x.f > 0).length;
          const msg = g.ph === 'fin' ? (trouve ? `Code trouvé par ${trouve} joueur${trouve > 1 ? 's' : ''}` : 'Personne n’a trouvé !') + (g.a >= 0 ? ` · +${g.g} pour ${nom(g.a)}` : '') : t ? `Essai ${moi.l.length + 1} sur ${g.x}` : moi ? (moi.f > 0 ? 'Bravo, code trouvé ! On attend les autres…' : 'Plus d’essai. On attend les autres…') : g.a === C.me && C.me >= 0 ? 'Ils cherchent ton code…' : 'Ils cherchent le code…';
          const secret = `<div class="mm-l secret"><span class="mm-c">${g.s ? g.s.map((c) => pion(c)).join('') : Array.from({ length: g.n }, () => '<i class="mm-p cache">?</i>').join('')}</span></div>`;
          const lignes = moi ? Array.from({ length: g.x }, (_, j) => { const l = moi.l[j]; return l ? `<div class="mm-l"><s>${j + 1}</s><span class="mm-c">${l[0].map((c) => pion(c)).join('')}</span>${fiches(g, l[1], l[2])}</div>` : j === moi.l.length && t ? saisie(g).replace('<span class="mm-c">', `<s>${j + 1}</s><span class="mm-c">`).replace(/<\/div>$/, `${fiches(g, 0, 0)}</div>`) : `<div class="mm-l vide"><s>${j + 1}</s><span class="mm-c">${new Array(g.n).fill(pion(-1)).join('')}</span>${fiches(g, 0, 0)}</div>`; }).join('') : '';
          const autres = g.b.map((x, i) => (x && i !== C.me ? `<div class="mm-a ${x.f > 0 ? 'ok' : x.f < 0 ? 'ko' : ''}"><p>${nom(i)}<small>${x.f > 0 ? `trouvé en ${x.l.length}` : x.f < 0 ? 'raté' : `${x.l.length}/${g.x}`}</small></p><div>${x.l.map((l) => `<div class="mm-m">${l[0] ? `<span>${l[0].map((c) => `<i style="background:${COUL[c][1]}"></i>`).join('')}</span>` : ''}${fiches(g, l[1], l[2])}</div>`).join('')}</div></div>` : '')).join('');
          return `<div class="mm${g.x > 10 ? ' ras' : ''}" style="--n:${g.n};--x:${g.x}">${moi ? `<div class="mm-moi"><p class="mm-msg" role="status">${msg} ${chrono}</p><div class="mm-pl">${secret}${lignes}</div>${t ? outils(g) : ''}${LEG}</div>` : ''}<div class="mm-aut">${moi ? '' : `<p class="mm-msg">${msg} ${chrono}</p>${secret}`}${autres}</div></div>`;
        }, (ui) => {
          ui.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => pose(+b.dataset.c))); ui.querySelectorAll('[data-j]').forEach((b) => (b.onclick = () => vide(+b.dataset.j)));
          ui.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => { if (b.dataset.a === 'ok') valide(); else if (b.dataset.a === 'eff') vide(); else { const k = U.shuffle(Array.from({ length: g.k }, (_, i) => i)); cur = cur.map((_, j) => (g.d ? U.int(0, g.k - 1) : k[j])); cible = -1; peindre(); } }));
        });
      }
      return {
        key(k, ev) { if (!role(jeu()) || !ev || ev.ctrlKey || ev.metaKey || ev.altKey) return false; const d = /^(?:Digit|Numpad)([1-8])$/.exec(ev.code || ''); if (d) pose(d[1] - 1); else if (ev.key === 'Backspace') vide(); else if (ev.key === 'Enter') valide(); else return false; return true; },
        draw(c, w, h, g) { peindre(); const t = C.ui.querySelector('.mm-tm'); if (t) { t.textContent = `${g.tm} s`; t.classList.toggle('vite', g.ph !== 'fin' && g.tm <= 10); } },
      };
    },
  });
})();
