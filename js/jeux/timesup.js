/* Time's Up : les mêmes noms en trois manches, d'abord décrits librement, puis en un seul mot, puis mimés.
   À distance, on écrit et on mime avec un pantin ; à voix haute, le jeu tient seulement les cartes, le sablier et les points. Habillage : loge de théâtre. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, M = ['', 'On décrit librement', 'Un seul mot', 'On mime'];
  const SONS = [['pop', 'Pop'], ['boom', 'Boum'], ['hit', 'Pan'], ['splash', 'Plouf'], ['jump', 'Hop'], ['tock', 'Toc'], ['bad', 'Aïe'], ['win', 'Tada']];
  // Pantin : bassin, tête, main gauche, main droite, pied gauche, pied droit, puis l'expression
  const REPOS = [100, 118, 100, 48, 66, 122, 134, 122, 84, 188, 116, 188, 0];
  const POSES = [[100, 118, 100, 48, 52, 40, 148, 40, 84, 188, 116, 188, 0], [100, 122, 110, 54, 150, 70, 150, 90, 70, 188, 130, 180, 3], [100, 140, 92, 74, 60, 110, 130, 60, 60, 176, 140, 188, 1], [100, 112, 100, 44, 88, 70, 114, 70, 80, 186, 150, 150, 2], [96, 118, 90, 50, 120, 56, 130, 130, 84, 188, 116, 188, 1], [104, 126, 118, 60, 150, 110, 60, 80, 66, 186, 120, 188, 0]];
  const plat = (s) => U.norm(s).replace(/^(le|la|les|l|un|une) /, '');
  /** Écart d'une faute de frappe, pas plus. */
  function proche(a, b) { if (a === b) return true; if (Math.min(a.length, b.length) < 6 || Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2)); }
  const rang = (s) => (s.match(/\b([ivx]+|\d+)\b/g) || []).join(); // Louis XIV n'est pas Louis XVI
  const juste = (c, s) => { const p = plat(s); return !!p && c.a.some((n) => { const q = plat(n); if (rang(p) !== rang(q)) return false; return proche(p, q) || proche(p.replace(/ /g, ''), q.replace(/ /g, '')); }); };
  /** Raison pour laquelle un indice est refusé, ou ''. */
  function refus(c, s, m) {
    const p = ' ' + U.norm(s) + ' '; if (!p.trim()) return 'Écris quelque chose'; if (m === 2 && /\s/.test(s.trim())) return 'Un seul mot dans cette manche';
    const w = c.a.flatMap((n) => U.norm(n).split(' ')).find((x) => (x.length > 3 || c.a.some((n) => U.norm(n) === x)) && !['dans', 'pour', 'avec', 'petit', 'petite', 'capitaine', 'reine', 'pere', 'prince'].includes(x) && (p.includes(' ' + x + ' ') || (x.length > 4 && p.includes(x)))); return w ? `« ${w} » fait partie du nom` : '';
  }

  class G extends GM.Base {
    constructor(c, P) {
      super(c, P); this.cote2 = c.mode === 'cote' && P.some((p) => p.type !== 'bot'); this.un = this.cote2 && (c.tel === 'un' || (c.tel !== 'chacun' && P.filter((p) => p.type !== 'bot').length < 2)); const perso = U.shuffle(U.liste(c.mots, /[\n;]+/, 200, 40).map((s) => { const a = s.split('/').map((n) => n.trim()).filter(Boolean); return { n: a[0], a, mot: '', phrase: '' }; }).filter((x) => x.n));
      this.jeu = U.shuffle((perso.length && c.melange === 'seuls' ? perso : perso.concat(U.shuffle(GM.TUNOMS.slice()))).slice(0, c.cartes));
      this.m = 0; this.tt = U.int(0, this.teams.length - 1); this.der = this.teams.map(() => -1); this.pts = this.teams.map(() => [0, 0, 0]); this.pose = REPOS.slice(); this.manche();
    }
    manche() { this.m++; if (this.m > 3) return this.finish(); this.pile = U.shuffle(this.jeu.slice()); this.info = `Manche ${this.m}/3 · ${M[this.m]}`; this.prochain(true); }
    /** Équipes où il reste quelqu'un pour parler et quelqu'un pour deviner. */
    camp(t) { return this.active().filter((i) => this.P[i].team === t && (!this.cote2 || this.un || this.P[i].type !== 'bot')); }
    /** Côte à côte, une seule personne connectée par équipe suffit : les autres devinent à voix haute. */
    mini() { return this.cote2 ? 1 : 2; }
    /** Appareil qui tient les cartes : celui de l'orateur, ou l'unique téléphone. */
    tient() { return this.un ? this.P.findIndex((p) => p.type !== 'bot' && !p.out) : this.turn; }
    robotise() { return !this.cote2 && this.bot(this.turn); }
    prochain(debut) {
      let t = this.tt, k = 0; do { t = (t + 1) % this.teams.length; k++; } while (this.camp(t).length < this.mini() && k <= this.teams.length); if (this.camp(t).length < this.mini()) return this.finish();
      this.tt = t; const l = this.camp(t); this.turn = this.der[t] = l.find((i) => i > this.der[t]) ?? l[0]; this.ph = 'pret'; this.tm = debut ? 25 : 18; this.bt = U.rnd(2, 3); this.fait = []; this.cote = []; this.fil = [];
    }
    ecrit() { return !this.cote2 && (this.cfg.comment === 'ecran' || this.bot(this.turn)); }
    debut() { this.ph = 'tour'; this.tm = this.cfg.turnTime; this.ev('jump'); this.carte(); }
    carte() { this.c = this.pile[0]; this.dit = 0; this.nb = 0; this.t0 = 0; this.pose = REPOS.slice(); this.bt = U.rnd(0.9, 1.8); if (!this.c) this.finTour(); }
    trouve(i, s) { this.pile.shift(); this.fait.push([this.c.n, 1]); this.sc[i]++; this.pts[this.tt][this.m - 1]++; if (s) this.fil.push(['r', i, s, 1]); this.fil.push(['c', i, this.c.n, 1]); this.ev('pick'); this.carte(); }
    passe(pourquoi) { this.pile.shift(); this.cote.push(this.c); this.fait.push([this.c.n, 0]); this.fil.push(['c', this.turn, pourquoi, 0]); this.ev('bad'); this.carte(); }
    finTour() { if (this.ph !== 'tour') return; if (this.pile.length || this.cote.length) this.pile = U.shuffle(this.pile.concat(this.cote)); this.cote = []; this.ph = this.pile.length ? 'fin' : 'manche'; this.tm = this.pile.length ? 5 : 10; this.ev(this.pile.length ? 'tock' : 'win'); }
    input(i, a) {
      const d = i === this.tient(), eq = this.P[i].team === this.tt;
      if (a.t === 'go' && d && this.ph === 'pret') return this.debut(); if (this.ph !== 'tour') return;
      if (a.t === 'dit' && d && this.m < 3 && this.ecrit()) { const s = U.ligne(a.s, this.m === 2 ? 25 : 90); if ((this.m === 2 && this.nb) || refus(this.c, s, this.m)) return; this.fil.push(['i', i, s, 0]); this.nb++; this.dit = 1; this.ev('tick'); }
      if (a.t === 'rep' && !d && eq && this.ecrit()) { const s = U.ligne(a.s, 40); if (s) this.repond(i, s); }
      if (a.t === 'oui' && d && !this.ecrit()) this.trouve(i); if (a.t === 'non' && d && (this.m > 1 || !this.ecrit())) this.passe(this.m === 1 ? 'Faute : carte mise de côté' : 'Passe');
      if (a.t === 'pose' && d && this.m === 3 && Array.isArray(a.p) && a.p.length === 13 && a.p.every(U.num)) { this.pose = a.p.map((v, k) => (k === 12 ? U.clamp(v | 0, 0, 3) : Math.round(U.clamp(v, 0, 200)))); this.dit = 1; }
      if (a.t === 'son' && d && this.m === 3 && SONS.some((s) => s[0] === a.k) && this.t - (this.ds || 0) > 0.25) { this.ds = this.t; this.ev(a.k); this.dit = 1; }
    }
    repond(i, s) {
      if (juste(this.c, s)) return this.trouve(i, s); this.fil.push(['r', i, s, 0]); this.ev('tick'); if (this.fil.length > 60) this.fil.splice(0, 20);
      if (this.m > 1 && this.cfg.unique && this.dit) this.passe('Mauvaise réponse : carte mise de côté');
    }
    step(dt) {
      this.tm -= dt; const b = this.robotise();
      if (this.cote2 && (this.ph === 'pret' || this.ph === 'tour')) { const k = this.tient(); if (k < 0) return this.finish(); if (this.P[k].type === 'bot') return this.ph === 'tour' ? this.finTour() : this.prochain(); } // l'orateur est parti
      if (this.ph === 'pret') { if (b ? (this.bt -= dt) <= 0 : !this.cote2 && this.tm <= 0) this.debut(); return; } if (this.ph === 'fin') { if (this.tm <= 0) this.prochain(); return; } if (this.ph === 'manche') { if (this.tm <= 0) this.manche(); return; }
      if (this.tm <= 0) return this.finTour(); this.t0 += dt; if (this.cote2) return; const c = this.c;
      if (b && (this.bt -= dt) <= 0) { // robot qui fait deviner
        const init = `Initiales : ${plat(c.n).split(' ').map((w) => w[0].toUpperCase()).join('. ')}.`, l = this.m === 1 ? [c.phrase || init, c.mot, init] : this.m === 2 ? [c.mot || init] : [null, null, init];
        if (this.nb < l.length) { if (l[this.nb]) this.fil.push(['i', this.turn, l[this.nb], 0]); this.nb++; this.dit = 1; } if (this.m === 3) this.pose = U.pick(POSES).slice(); this.bt = this.m === 1 ? U.rnd(5, 7) : 1.6;
      }
      const l = this.camp(this.tt).filter((i) => i !== this.turn); if ((!this.dit && this.ecrit()) || this.t0 < 1.8 || l.some((i) => !this.bot(i))) return; const i = U.pick(l); this.bot(i); // un humain dans l'équipe : c'est à lui de deviner
      if (Math.random() < dt * [[0.1, 0.16, 0.24], [0.13, 0.22, 0.34], [0.09, 0.16, 0.26]][this.m - 1][this.cfg.bot]) { if (Math.random() < 0.82) this.trouve(i, c.n); else if (this.m === 1 || this.cfg.unique) this.repond(i, (U.pick(this.jeu.filter((x) => x !== c)) || { n: '…' }).n); }
    }
    drop(i) { if (this.over) return; if (i === this.turn && !this.un && this.ph === 'tour') { this.finTour(); return; } if (i === this.turn && this.ph === 'pret') this.prochain(); }
    view(i) {
      const moi = i === this.tient() && i >= 0, tour = this.ph === 'tour';
      return { ph: this.ph, m: this.m, t: this.tt, c: tour && this.c && moi ? this.c.n : null, n: this.pile.length, k: this.jeu.length, z: this.fait.length, f: this.ph === 'tour' ? [] : this.fait, l: this.fil.slice(-9), e: this.ecrit() ? 1 : 0, nb: this.nb || 0, d: this.dit ? 1 : 0, p: this.m === 3 && tour && !this.cote2 ? this.pose : null, co: this.cote2 ? (this.un ? 2 : 1) : 0, x: moi ? 1 : 0, s: this.pts, u: this.cfg.unique ? 1 : 0, tm: Math.max(0, Math.ceil(this.tm)) };
    }
  }

  /* ---------- Pantin ---------- */
  const vers = (a, b, l) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return d <= l ? b : [a[0] + (b[0] - a[0]) / d * l, a[1] + (b[1] - a[1]) / d * l]; };
  /** Coude ou genou : l'articulation entre a et b, deux os de longueur l, pliée du côté s. */
  const pli = (a, b, l, s) => { const d = Math.max(0.1, Math.hypot(b[0] - a[0], b[1] - a[1])), h = Math.sqrt(Math.max(0, l * l - d * d / 4)); return [(a[0] + b[0]) / 2 - (b[1] - a[1]) / d * h * s, (a[1] + b[1]) / 2 + (b[0] - a[0]) / d * h * s]; };
  const BOUCHE = ['M-7 7q7 7 14 0', 'M-7 11q7-8 14 0', 'M-6 9h12', 'M0 5a4 5 0 1 0 .1 0z'], SOURCIL = ['', 'M-10-9l6 3M10-9l-6 3', 'M-10-10l7 5M10-10l-7 5', 'M-10-13q3-3 6 0M4-13q3-3 6 0'];
  function pantin(p, coul, prises) {
    const H = [p[0], p[1]], T = [p[2], p[3]], u = Math.hypot(H[0] - T[0], H[1] - T[1]) || 1, E = [T[0] + (H[0] - T[0]) / u * 22, T[1] + (H[1] - T[1]) / u * 22], L = 33, J = 37;
    const mg = vers(E, [p[4], p[5]], L * 2), md = vers(E, [p[6], p[7]], L * 2), pg = vers(H, [p[8], p[9]], J * 2), pd = vers(H, [p[10], p[11]], J * 2), os = (a, b, l, s) => { const k = pli(a, b, l, s); return `M${a.map(U.r1)}L${k.map(U.r1)}L${b.map(U.r1)}`; }, c = [mg, md, pg, pd];
    return `<ellipse cx="${U.r1(H[0])}" cy="194" rx="42" ry="5" fill="rgba(0,0,0,.25)"/><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${os(H, pg, J, 1)}${os(H, pd, J, -1)}" stroke="#2b1a2e" stroke-width="11"/><path d="M${E.map(U.r1)}L${H.map(U.r1)}" stroke="${coul}" stroke-width="22"/><path d="${os(E, mg, L, -1)}${os(E, md, L, 1)}" stroke="${coul}" stroke-width="9"/></g>${c.map((q, k) => `<circle cx="${U.r1(q[0])}" cy="${U.r1(q[1])}" r="${k < 2 ? 7 : 8}" fill="${k < 2 ? '#fff' : '#2b1a2e'}"/>`).join('')}<g transform="translate(${T.map(U.r1)})"><circle r="19" fill="#fbead2" stroke="#2b1a2e" stroke-width="2.5"/><circle cx="-6" cy="-3" r="2.4"/><circle cx="6" cy="-3" r="2.4"/><path d="${BOUCHE[p[12]]}${SOURCIL[p[12]]}" fill="none" stroke="#2b1a2e" stroke-width="2.5" stroke-linecap="round"/></g>${prises ? [[H, 0], [T, 2], [mg, 4], [md, 6], [pg, 8], [pd, 10]].map(([q, k]) => `<circle class="pr" data-k="${k}" cx="${U.r1(q[0])}" cy="${U.r1(q[1])}" r="${k === 2 ? 23 : 15}"/>`).join('') : ''}`;
  }

  GM.engine('timesup', {
    create: (c, P) => new G(c, P), dom: true, perPlayer: true, nocount: true, hud: 'left', hz: 10,
    keys: 'Celui qui fait deviner voit la carte. Son équipe répond avant la fin du sablier',
    theme: { bg: '#3a1537', fg: '#2b1a2e', ac: '#ff7a3d', panel: 'rgba(255,246,228,.97)', font: "'Paytone One',sans-serif", gfont: 'Paytone+One', rad: '18px' },
    client(C) {
      const ecran = GM.ecran(C), e = U.esc, svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 200 204'); svg.setAttribute('class', 'tu-pantin'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Pantin du mime');
      let pose = REPOS.slice(), prise = -1, env = 0, carte = '', filS = '', vuP = null, avert = '', rep = '';
      const jeu = () => C.snap && C.snap.g, eq = (t) => C.cfg.teams[t], nom = (i) => `<b style="--c:${C.P[i].color}">${e(C.name(i))}</b>`, coul = () => C.P[C.snap.tu].color;
      const envoie = (f) => { const t = performance.now(); if (f || t - env > 80) { env = t; C.send({ t: 'pose', p: pose.map(Math.round) }); } };
      const pt = (ev) => { const r = svg.getBoundingClientRect(), s = Math.min(r.width / 200, r.height / 204); return [(ev.clientX - r.left - (r.width - 200 * s) / 2) / s, (ev.clientY - r.top - (r.height - 204 * s) / 2) / s]; };
      svg.addEventListener('pointerdown', (ev) => { const g = jeu(); if (!g || !g.x || g.ph !== 'tour') return; const [x, y] = pt(ev); let m = 34; for (const k of [4, 6, 8, 10, 2, 0]) { const q = svg.querySelector(`[data-k="${k}"]`), d = q ? Math.hypot(+q.getAttribute('cx') - x, +q.getAttribute('cy') - y) : 99; if (d < m) { m = d; prise = k; } } if (prise >= 0) { ev.preventDefault(); svg.setPointerCapture(ev.pointerId); } });
      svg.addEventListener('pointermove', (ev) => { if (prise < 0) return; const [x, y] = pt(ev).map((v) => U.clamp(v, 6, 196)); if (prise === 0) { const dx = x - pose[0], dy = y - pose[1]; for (let k = 0; k < 8; k++) pose[k] = U.clamp(pose[k] + (k % 2 ? dy : dx), 0, 200); if (y < 100) for (const k of [9, 11]) pose[k] = U.clamp(pose[k] + dy, 0, 200); } else { pose[prise] = x; pose[prise + 1] = y; if (prise === 2) { const q = vers([pose[0], pose[1]], [x, y], 78); pose[2] = q[0]; pose[3] = q[1]; } } envoie(); });
      const lache = () => { if (prise >= 0) { prise = -1; envoie(true); } }; svg.addEventListener('pointerup', lache); svg.addEventListener('pointercancel', lache);
      const score = (g) => `<div class="tu-sc">${g.s.map((l, t) => `<div class="${t === g.t ? 'tour' : ''}" style="--k:${eq(t).c}"><b>${eq(t).n}</b><span>${l.map((n, k) => `<i class="${k + 1 === g.m ? 'on' : ''}" title="Manche ${k + 1}">${k < g.m ? n : '·'}</i>`).join('')}</span><strong>${l.reduce((a, b) => a + b)}</strong></div>`).join('')}</div>`;
      function peindre() {
        const g = jeu(); if (!g) return; const tu = C.snap.tu, moi = !!g.x, T = C.me >= 0 ? C.P[C.me].team : -1, dev = !moi && T === g.t && g.ph === 'tour' && g.e, id = `${g.m}.${tu}.${g.z}.${g.ph}`; if (id !== carte) { carte = id; pose = REPOS.slice(); prise = -1; avert = ''; }
        const neuf = ecran([g.ph, g.m, g.t, tu, g.c, g.n, g.f, g.s, g.e, g.m === 2 ? g.nb : 0, dev, avert, !!C.snap.ov, g.co, g.x], () => {
          const tete = `<p class="tu-m"><span>Manche ${g.m}</span> ${M[g.m]}</p>`;
          const cl = `tu ${g.co ? 'co' : ''} ${g.co === 2 ? 'un' : ''}`; if (g.ph === 'pret') return `<div class="${cl}">${score(g)}<div class="tu-bloc">${tete}<p class="tu-r">${{ 1: 'Parle autant que tu veux, sans dire un mot du nom. Interdit de passer.', 2: 'Un seul mot par carte, et une seule réponse. Tu peux passer.', 3: 'Plus un mot : tu mimes, bruitages permis. Une seule réponse. Tu peux passer.' }[g.m]}</p><p class="tu-g">${g.co === 2 ? `<span class="tu-eq" style="--k:${eq(g.t).c}">Équipe ${eq(g.t).n}</span>Passe le téléphone à celui qui fait deviner` : moi ? 'C’est à toi de faire deviner !' : `${nom(tu)} fait deviner l’équipe ${eq(g.t).n}`}</p>${moi ? '<button type="button" class="go gros" data-a="go">Retourner le sablier</button>' : ''}<p><em class="tu-tm"></em></p></div></div>`;
          if (g.ph !== 'tour') return `<div class="${cl}">${score(g)}<div class="tu-bloc">${g.ph === 'manche' ? `<p class="tu-m"><span>Fin de la manche ${g.m}</span></p><p class="tu-r">${g.m < 3 ? `Les ${g.k} mêmes noms reviennent. Prochaine manche : ${M[g.m + 1].toLowerCase()}.` : 'Le rideau tombe !'}</p>` : `<p class="tu-m"><span>Temps écoulé</span> encore ${g.n} carte${g.n > 1 ? 's' : ''}</p>`}<ul class="tu-f">${g.f.map(([n, k]) => `<li class="${k ? 'ok' : 'ko'}">${e(n)}</li>`).join('') || '<li>Aucune carte ce tour-ci</li>'}</ul></div></div>`;
          const mime = g.m === 3 && !g.co ? `<div class="tu-scene"></div>${moi ? `<div class="tu-o">${['Content', 'Triste', 'Fâché', 'Surpris'].map((x, k) => `<button type="button" data-v="${k}">${x}</button>`).join('')}<button type="button" data-a="droit">Redresser</button></div><div class="tu-o">${SONS.map(([k, x]) => `<button type="button" class="s" data-s="${k}">${x}</button>`).join('')}</div>` : ''}` : '';
          const haut = g.c ? `<div class="tu-carte"><small>Fais deviner</small>${e(g.c)}</div>` : `<p class="tu-g">${g.co === 2 ? `Équipe ${eq(g.t).n}` : nom(tu)} ${g.m === 3 ? 'mime' : 'parle'}…${dev ? ' Devine !' : g.co === 1 && T === g.t ? ' Devine à voix haute !' : ''}</p>`;
          const dire = moi && g.e && g.m < 3 && !(g.m === 2 && g.nb) ? `<form class="tu-form" data-f="dit"><input name="dit" maxlength="${g.m === 2 ? 25 : 90}" autocomplete="off" placeholder="${g.m === 2 ? 'Ton seul mot' : 'Décris-le sans dire son nom'}" aria-label="Ton indice"><button class="go">Dire</button></form>` : dev ? '<form class="tu-form" data-f="rep"><input name="rep" maxlength="40" autocomplete="off" placeholder="C’est qui ?" aria-label="Ta réponse"><button class="go">Répondre</button></form>' : '';
          const actes = moi ? `<div class="tu-o">${g.e ? '' : '<button type="button" class="go gros" data-a="oui">Trouvé !</button>'}${g.m > 1 || !g.e ? `<button type="button" class="${g.e ? '' : 'gros'}" data-a="non">${g.m === 1 ? 'Faute' : 'Passer'}</button>` : ''}</div>` : '';
          return `<div class="${cl}">${score(g)}<div class="tu-bloc">${tete}<div class="tu-sab"><i></i><em class="tu-tm"></em><small>${g.n} carte${g.n > 1 ? 's' : ''}</small></div>${haut}${mime}${avert ? `<p class="tu-av">${e(avert)}</p>` : ''}${dire}${actes}<ul class="tu-l"></ul></div></div>`;
        }, (ui, mem) => {
          filS = ''; vuP = null; const sc = ui.querySelector('.tu-scene'); if (sc) sc.append(svg);
          ui.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => { const a = b.dataset.a; if (a === 'droit') { pose = REPOS.slice(); envoie(true); } else C.send({ t: a }); })); ui.querySelectorAll('[data-v]').forEach((b) => (b.onclick = () => { pose[12] = +b.dataset.v; envoie(true); })); ui.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => C.send({ t: 'son', k: b.dataset.s })));
          const f = ui.querySelector('form'); if (!f) return; const x = f.querySelector('input'); if (!C.touch || rep === f.dataset.f) x.focus();
          f.onsubmit = (ev) => { ev.preventDefault(); const s = x.value.trim(), g2 = jeu(); if (!s) return; rep = f.dataset.f; if (rep === 'dit') { const r = refus({ a: g2.c ? noms(g2.c) : [''] }, s, g2.m); if (r) { avert = r; peindre(); return; } avert = ''; } C.send({ t: rep, s }); x.value = ''; mem[rep] = ''; x.focus(); if (rep === 'dit') peindre(); };
        });
        if (g.p) { const p = moi ? pose : g.p, k = p.join() + moi; if (k !== vuP || neuf) { vuP = k; svg.innerHTML = pantin(p, coul(), moi); svg.style.touchAction = moi ? 'none' : ''; } }
        const L = C.ui.querySelector('.tu-l'); if (L) { const s = JSON.stringify(g.l); if (s !== filS) { filS = s; L.innerHTML = g.l.map(([t, i, x, k]) => (t === 'i' ? `<li class="i">« ${e(x)} »</li>` : t === 'r' ? `<li class="${k ? 'ok' : 'ko'}">${nom(i)} ${e(x)}</li>` : `<li class="c ${k ? 'ok' : 'ko'}">${k ? 'Trouvé : ' : ''}${e(x)}</li>`)).reverse().join(''); } }
      }
      const noms = (n) => (GM.TUNOMS.find((x) => x.n === n) || { a: [n] }).a;
      return { draw(c, w, h, g) { peindre(); const t = C.ui.querySelector('.tu-tm'); if (t) t.textContent = g.co && g.ph === 'pret' ? '' : `${g.tm} s`; const s = C.ui.querySelector('.tu-sab'); if (s) { s.style.setProperty('--p', g.tm / C.cfg.turnTime); s.classList.toggle('vite', g.tm <= 8); } } };
    },
  });
})();
