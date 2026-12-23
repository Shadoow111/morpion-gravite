/* Le Grand Bluff : chacun invente une fausse réponse, puis on cherche la vraie. Habillage : plateau télé violet. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U;
  /* [question, vraie réponse, trois mensonges pour les robots] */
  const Q = [
    ['Combien de cœurs possède une pieuvre ?', 'Trois', 'Un', 'Huit', 'Cinq'],
    ['Quel pays a la forme d’une botte ?', 'L’Italie', 'Le Portugal', 'Le Chili', 'La Grèce'],
    ['Quel animal produit des crottes en forme de cube ?', 'Le wombat', 'Le castor', 'Le paresseux', 'Le tatou'],
    ['De quelle couleur est la peau de l’ours polaire sous ses poils ?', 'Noire', 'Rose', 'Blanche', 'Bleue'],
    ['Quel est le plus grand organe du corps humain ?', 'La peau', 'Le foie', 'Le poumon', 'L’intestin'],
    ['En quelle matière les Romains écrivaient-ils sur des tablettes réutilisables ?', 'La cire', 'Le plomb', 'Le savon', 'Le cuir'],
    ['Quel fruit a ses graines à l’extérieur ?', 'La fraise', 'La figue', 'Le kiwi', 'La grenade'],
    ['Comment appelle-t-on le petit de la grenouille ?', 'Le têtard', 'Le grenouillon', 'L’alevin', 'Le crapelet'],
    ['Quelle planète tourne presque couchée sur le côté ?', 'Uranus', 'Mars', 'Saturne', 'Vénus'],
    ['Quel est le seul mammifère capable de voler vraiment ?', 'La chauve-souris', 'L’écureuil volant', 'Le lémur', 'L’ornithorynque'],
    ['Quel métal est liquide à température ambiante ?', 'Le mercure', 'Le gallium', 'Le zinc', 'L’étain'],
    ['Combien d’os compte le corps d’un adulte ?', '206', '312', '154', '98'],
    ['Quel animal dort debout et peut verrouiller ses pattes ?', 'Le cheval', 'La chèvre', 'Le cochon', 'Le kangourou'],
    ['Quelle est la capitale de l’Australie ?', 'Canberra', 'Sydney', 'Melbourne', 'Perth'],
    ['Quel oiseau peut voler en marche arrière ?', 'Le colibri', 'Le martinet', 'La buse', 'Le pigeon'],
    ['Quelle planète est la plus chaude du système solaire ?', 'Vénus', 'Mercure', 'Mars', 'Jupiter'],
    ['Avec quel organe le serpent capte-t-il surtout les odeurs avec sa langue ?', 'L’organe de Jacobson', 'La glande pinéale', 'La fossette nasale', 'Le bulbe lingual'],
    ['Comment appelle-t-on la peur des araignées ?', 'L’arachnophobie', 'L’entomophobie', 'L’apiphobie', 'L’ophiophobie'],
    ['Quel est le plus long fleuve de France ?', 'La Loire', 'La Seine', 'Le Rhône', 'La Garonne'],
    ['Quel animal a les empreintes digitales très proches des nôtres ?', 'Le koala', 'Le raton laveur', 'La loutre', 'Le panda'],
    ['Quelle est la vitesse approximative de la lumière, en kilomètres par seconde ?', '300 000', '30 000', '1 000 000', '150 000'],
    ['Quel gaz les plantes absorbent-elles pour grandir ?', 'Le dioxyde de carbone', 'L’oxygène', 'L’azote', 'L’hélium'],
    ['Chez quel animal est-ce le mâle qui porte les petits ?', 'L’hippocampe', 'Le manchot', 'La seiche', 'Le saumon'],
    ['Quel est le plus petit pays du monde ?', 'Le Vatican', 'Monaco', 'Saint-Marin', 'Malte'],
    ['Combien de cases compte un échiquier ?', '64', '81', '100', '48'],
    ['Quel insecte communique par une « danse » ?', 'L’abeille', 'La fourmi', 'La libellule', 'Le grillon'],
    ['Quel océan est le plus grand ?', 'Le Pacifique', 'L’Atlantique', 'L’Indien', 'L’Arctique'],
    ['De quoi sont principalement faits nos ongles ?', 'De kératine', 'De calcium', 'De collagène', 'D’ivoire'],
  ];
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.deck = U.shuffle(Q.map((_, i) => i)); this.r = 0; this.next(); }
    next() {
      if (this.r >= this.cfg.rounds) return this.finish();
      this.q = Q[this.deck[this.r % this.deck.length]]; this.r++; this.ph = 'mentir'; this.tm = this.cfg.lieTime; this.men = {}; this.vote = {}; this.opt = []; this.bt = this.P.map(() => U.rnd(2, 9)); this.info = `Question ${this.r}/${this.cfg.rounds}`;
    }
    voter() {
      const l = [{ s: this.q[1], a: [] }];
      for (const [i, s] of Object.entries(this.men)) { const e = l.find((o) => U.norm(o.s) === U.norm(s)); if (e) e.a.push(+i); else l.push({ s, a: [+i] }); }
      const faux = U.shuffle(this.q.slice(2));
      while (l.length < 4 && faux.length) { const s = faux.pop(); if (!l.some((o) => U.norm(o.s) === U.norm(s))) l.push({ s, a: [] }); }
      this.vrai = l[0]; this.opt = U.shuffle(l); this.ph = 'voter'; this.tm = this.cfg.voteTime; this.bt = this.P.map(() => U.rnd(2, 8)); this.ev('tock');
    }
    bilan() {
      this.ph = 'bilan'; this.tm = 9;
      for (const [i, k] of Object.entries(this.vote)) { const o = this.opt[k]; if (o === this.vrai) this.sc[i] += 3; else for (const a of o.a) if (a !== +i) this.sc[a] += 2; }
      this.ev('win');
    }
    peut(i, k) { const o = this.opt[k]; return !!o && !(o.a.includes(i) && o !== this.vrai); }
    input(i, a) {
      if (a.t === 'm' && this.ph === 'mentir') { const s = U.ligne(a.s, 50); if (!s) return; if (U.norm(s) === U.norm(this.q[1])) return this.say('Une réponse ressemble trop à la vérité, essaie autre chose'); this.men[i] = s; this.ev('tick'); }
      if (a.t === 'v' && this.ph === 'voter' && this.vote[i] === undefined && this.peut(i, a.k | 0)) { this.vote[i] = a.k | 0; this.ev('tick'); }
    }
    step(dt) {
      this.tm -= dt; const l = this.active();
      if (this.ph === 'mentir') {
        for (const i of l) if (this.men[i] === undefined && this.bot(i) && (this.bt[i] -= dt) < 0) this.men[i] = U.pick(this.q.slice(2));
        if (this.tm <= 0 || l.every((i) => this.men[i] !== undefined)) this.voter();
      } else if (this.ph === 'voter') {
        for (const i of l) if (this.vote[i] === undefined && this.bot(i) && (this.bt[i] -= dt) < 0) { const juste = Math.random() < [0.2, 0.4, 0.65][this.cfg.bot], ok = this.opt.map((_, k) => k).filter((k) => this.peut(i, k)); this.vote[i] = juste ? this.opt.indexOf(this.vrai) : U.pick(ok); }
        if (this.tm <= 0 || l.every((i) => this.vote[i] !== undefined)) this.bilan();
      } else if (this.tm <= 0) this.next();
    }
    view(i) {
      const fin = this.ph === 'bilan';
      return { ph: this.ph, r: this.r, q: this.q[0], my: this.men[i] || '', v: this.vote[i] ?? -1, n: this.ph === 'mentir' ? Object.keys(this.men).length : Object.keys(this.vote).length, tm: Math.max(0, Math.ceil(this.tm)),
        o: this.ph === 'mentir' ? [] : this.opt.map((o, k) => ({ s: o.s, moi: o.a.includes(i) && o !== this.vrai ? 1 : 0, ...(fin ? { a: o.a, vrai: o === this.vrai ? 1 : 0, par: Object.keys(this.vote).filter((j) => this.vote[j] === k).map(Number) } : {}) })) };
    }
  }
  GM.engine('bluff', {
    create: (c, P) => new G(c, P), dom: true, nocount: true, hud: 'left', perPlayer: true, hz: 4,
    keys: 'Invente une réponse crédible, puis clique sur celle que tu crois vraie. +3 pour la vérité, +2 par joueur piégé',
    theme: { bg: '#2b1055', fg: '#fff6e0', ac: '#ffbe0b', panel: 'rgba(60,24,110,.95)', font: "'Baloo 2',sans-serif", gfont: 'Baloo+2:wght@500;800', rad: '16px' },
    client(C) {
      const ecran = GM.ecran(C);
      return {
        draw(c, w, h, g) {
          const t = C.ui.querySelector('#tm'); if (t) t.textContent = `${g.tm} s`;
          ecran([g.ph, g.r, g.my, g.v, g.n], () => {
            const noms = (l) => l.map((i) => U.esc(C.name(i))).join(', ');
            const msg = g.ph === 'mentir' ? (g.my ? 'Mensonge posé ! Tu peux encore le changer' : 'Invente une fausse réponse') : g.ph === 'voter' ? 'Laquelle est vraie ?' : 'La vérité éclate !';
            return `<div class="feuille"><h3>${U.esc(g.q)}</h3><p class="cons">${msg} <em id="tm">${g.tm} s</em></p>${g.ph === 'mentir' ? (C.me >= 0 ? `<form><input name="q${g.r}" maxlength="50" autocomplete="off" placeholder="Ton mensonge"><button class="go">Envoyer</button></form>` : '') + (g.my ? `<p>Ta réponse : <b>${U.esc(g.my)}</b></p>` : '') : `<div class="choix">${g.o.map((o, k) => `<button type="button" data-k="${k}" class="${o.vrai ? 'vrai' : ''}${g.v === k ? ' pris' : ''}" ${g.ph !== 'voter' || g.v >= 0 || o.moi || C.me < 0 ? 'disabled' : ''}><b>${U.esc(o.s)}</b>${g.ph === 'bilan' ? `<small>${o.vrai ? 'La vérité' : o.a.length ? `Mensonge de ${noms(o.a)}` : 'Leurre du présentateur'}${o.par.length ? ` · choisi par ${noms(o.par)}` : ''}</small>` : o.moi ? '<small>ton mensonge</small>' : ''}</button>`).join('')}</div>`}</div>`;
          }, (ui, mem) => {
            const f = ui.querySelector('form'); if (f) { const n = f.querySelector('input'); if (!C.touch && !g.my) n.focus(); f.onsubmit = (e) => { e.preventDefault(); if (n.value.trim()) { C.send({ t: 'm', s: n.value }); mem[n.name] = ''; n.value = ''; } }; }
            ui.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => C.send({ t: 'v', k: +b.dataset.k })));
          });
        },
      };
    },
  });
})();
