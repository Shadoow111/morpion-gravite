/* Petit Bac : une lettre, des catégories, et on vote pour écarter les réponses douteuses. Habillage : copie d'écolier. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U;
  const LETTRES = 'ABCDFGLMPRST';
  /* Catégories et mots connus des robots. */
  const CAT = {
    Prénom: 'Alice Arthur Bruno Béatrice Chloé Camille David Diane Fanny Fabien Gaël Gabriel Léa Louis Marie Marc Paul Pauline Rose Rémi Sarah Simon Tom Théo',
    Animal: 'Âne Araignée Belette Baleine Chat Cheval Dauphin Dromadaire Faucon Fourmi Girafe Gorille Lion Loup Mouton Marmotte Panda Poule Renard Rat Singe Souris Tigre Tortue',
    'Pays ou ville': 'Allemagne Angers Belgique Brest Canada Chine Danemark Dijon France Finlande Grèce Grenoble Lyon Laos Maroc Metz Pérou Paris Russie Rennes Suisse Strasbourg Toulouse Turquie',
    Métier: 'Avocat Architecte Boulanger Boucher Coiffeur Chirurgien Dentiste Docteur Facteur Fleuriste Garagiste Guide Libraire Luthier Maçon Menuisier Pompier Peintre Routier Réceptionniste Serveur Soudeur Tailleur Traducteur',
    'Fruit ou légume': 'Abricot Artichaut Banane Betterave Cerise Carotte Datte Figue Fraise Groseille Goyave Laitue Litchi Melon Mangue Poire Poireau Radis Raisin Salade Salsifis Tomate Topinambour',
    Objet: 'Aspirateur Agrafeuse Balai Bougie Chaise Ciseaux Dé Drap Fourchette Fauteuil Gomme Gant Lampe Louche Marteau Miroir Peigne Poêle Râteau Rideau Stylo Savon Table Tabouret',
  };
  const NOMS = Object.keys(CAT), init = (s) => U.norm(s)[0];
  /** Catégories de la partie : celles de l'hôte (« Nom : mot, mot »), seules ou mêlées à celles du jeu. */
  function categories(c) {
    const l = U.liste(c.mots, /[\n;]+/, 60, 400).map((x) => { const [n, ...m] = x.split(':'); return [U.ligne(n, 32), U.liste(m.join(':'), ',', 60, 24)]; }).filter(([n]) => n);
    return new Map([...(l.length && c.melange !== 'mix' ? [] : NOMS.map((n) => [n, CAT[n].split(' ')])), ...l]);
  }
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.C = categories(c); this.ls = U.shuffle(LETTRES.split('')); this.r = 0; this.next(); }
    next() {
      if (this.r >= this.cfg.rounds) return this.finish();
      this.l = this.ls[this.r % this.ls.length]; this.r++; this.cats = U.shuffle([...this.C.keys()]).slice(0, this.cfg.cats); this.rep = this.P.map(() => this.cats.map(() => '')); this.non = {}; this.ok = {}; this.ph = 'remplir'; this.tm = this.cfg.time; this.bt = this.P.map(() => U.rnd(0.4, 1) * this.cfg.time * [1.1, 0.85, 0.6][this.lvl(0)]); this.info = `Manche ${this.r}/${this.cfg.rounds} · lettre ${this.l}`;
    }
    stop(i) { if (this.stoppe || this.tm <= 8) return; this.tm = 8; this.say(`${this.P[i].name} a fini : plus que 8 secondes !`); this.ev('bad'); }
    valide(i, k) { const s = this.rep[i][k]; return !!s && s.length > 1 && init(s) === this.l.toLowerCase(); }
    /** Refusée si la majorité des autres joueurs l'a barrée. */
    barree(i, k) { const v = this.active().filter((j) => j !== i && this.P[j].type !== 'bot'); const n = v.filter((j) => this.non[`${i}.${k}.${j}`]).length; return n > 0 && n * 2 >= v.length; }
    points(i, k) { if (!this.valide(i, k) || this.barree(i, k)) return 0; const s = U.norm(this.rep[i][k]); return this.P.some((_, j) => j !== i && this.valide(j, k) && U.norm(this.rep[j][k]) === s) ? 1 : 2; }
    corriger() { this.ph = 'voter'; this.tm = this.cfg.voteTime; this.ok = {}; this.ev('tock'); }
    bilan() { for (let i = 0; i < this.P.length; i++) for (let k = 0; k < this.cats.length; k++) this.sc[i] += this.points(i, k); this.ev('win'); this.next(); }
    input(i, a) {
      if (a.t === 'm' && this.ph === 'remplir' && a.r === this.r && this.cats[a.k] !== undefined) this.rep[i][a.k | 0] = U.ligne(a.s, 24);
      if (a.t === 'fini' && this.ph === 'remplir' && this.rep[i].every(Boolean)) this.stop(i);
      if (a.t === 'non' && this.ph === 'voter' && a.i !== i && this.rep[a.i] && this.cats[a.k] !== undefined) { const k = `${a.i | 0}.${a.k | 0}.${i}`; this.non[k] = !this.non[k]; this.ev('tick'); }
      if (a.t === 'ok' && this.ph === 'voter') this.ok[i] = 1;
    }
    step(dt) {
      this.tm -= dt; const l = this.active();
      if (this.ph === 'remplir') {
        for (const i of l) if (this.bot(i) && this.bt[i] > 0 && (this.bt[i] -= dt) <= 0) {
          this.rep[i] = this.cats.map((c) => { const m = this.C.get(c).filter((x) => init(x) === this.l.toLowerCase()); return m.length && Math.random() < [0.4, 0.7, 0.9][this.cfg.bot] ? U.pick(m) : ''; });
          if (this.cfg.bot === 2 && this.rep[i].every(Boolean)) this.stop(i);
        }
        if (this.tm <= -0.6) this.corriger();
      } else if (this.tm <= 0 || l.every((i) => this.ok[i] || this.P[i].type === 'bot') && this.tm < this.cfg.voteTime - 4) this.bilan();
    }
    view(i) {
      const v = this.ph === 'voter';
      return { ph: this.ph, r: this.r, l: this.l, c: this.cats, my: this.rep[i] || [], tm: Math.max(0, Math.ceil(this.tm)), pret: this.ok[i] ? 1 : 0,
        t: v ? this.P.map((_, j) => this.cats.map((__, k) => ({ s: this.rep[j][k], p: this.points(j, k), n: this.non[`${j}.${k}.${i}`] ? 1 : 0 }))) : null };
    }
  }
  GM.engine('bac', {
    create: (c, P) => new G(c, P), dom: true, nocount: true, hud: 'left', perPlayer: true, hz: 4,
    keys: 'Trouve un mot par catégorie. Une réponse unique vaut 2 points, partagée 1. Au vote, clique sur une réponse pour la refuser',
    theme: { bg: '#3d5a80', fg: '#1d2a3a', ac: '#d1495b', panel: 'rgba(253,251,243,.97)', font: "'Patrick Hand',cursive", gfont: 'Patrick+Hand', rad: '10px' },
    client(C) {
      const ecran = GM.ecran(C); let manche = 0, mots = [];
      return {
        draw(c, w, h, g) {
          const t = C.ui.querySelector('#tm'); if (t) t.textContent = `${g.tm} s`;
          if (g.r !== manche) { manche = g.r; mots = g.my.slice(); }
          ecran([g.ph, g.r, g.pret, g.t], () => {
            const tete = `<div class="lettre">${g.l}</div>`;
            if (g.ph === 'remplir') return `<div class="feuille">${tete}<p class="cons">Un mot en ${g.l} par ligne <em id="tm">${g.tm} s</em></p><form class="bac">${g.c.map((n, k) => `<label>${U.esc(n)}<input name="b${g.r}-${k}" data-k="${k}" maxlength="24" autocomplete="off" ${C.me < 0 ? 'disabled' : ''}></label>`).join('')}<button class="go">J’ai fini !</button></form></div>`;
            return `<div class="feuille">${tete}<p class="cons">Barre ce qui ne va pas <em id="tm">${g.tm} s</em></p><div class="corrige">${g.c.map((n, k) => `<h4>${U.esc(n)}</h4><div>${g.t.map((l, i) => `<button type="button" data-i="${i}" data-k="${k}" class="${l[k].n ? 'barre' : ''}" style="--c:${C.P[i].color}" ${i === C.me || !l[k].s || C.me < 0 ? 'disabled' : ''}><small>${U.esc(C.name(i))}</small>${U.esc(l[k].s || '—')} <b>+${l[k].p}</b></button>`).join('')}</div>`).join('')}</div>${C.me >= 0 ? `<button type="button" class="go" data-ok ${g.pret ? 'disabled' : ''}>${g.pret ? 'On attend…' : 'C’est bon'}</button>` : ''}</div>`;
          }, (ui) => {
            const f = ui.querySelector('form');
            if (f) {
              const l = [...f.querySelectorAll('input')];
              l.forEach((e, k) => { e.value = mots[k] || ''; e.oninput = () => { mots[k] = e.value; C.send({ t: 'm', r: g.r, k, s: e.value }); }; });
              if (!C.touch && l[0]) l[0].focus();
              f.onsubmit = (ev) => { ev.preventDefault(); const vide = l.find((e) => !e.value.trim()); if (vide) vide.focus(); else C.send({ t: 'fini' }); };
            }
            ui.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => C.send({ t: 'non', i: +b.dataset.i, k: +b.dataset.k })));
            const ok = ui.querySelector('[data-ok]'); if (ok) ok.onclick = () => C.send({ t: 'ok' });
          });
        },
      };
    },
  });
})();
