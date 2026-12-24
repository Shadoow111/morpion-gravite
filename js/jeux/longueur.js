/* Sur la Même Longueur : un guide donne un indice, les autres placent l'aiguille entre deux extrêmes. Habillage : vieux poste de radio. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U;
  // Deux extrêmes qui font débattre : chacun doit avoir son avis sur ce qui va entre les deux
  const AXES = [
    ['Cadeau nul', 'Cadeau parfait'],
    ['De gauche', 'De droite'],
    ['Excuse bidon', 'Excuse en béton'],
    ['Premier rendez-vous raté', 'Premier rendez-vous parfait'],
    ['Red flag', 'Green flag'],
    ['À dire à sa grand-mère', 'À ne jamais dire à sa grand-mère'],
    ['Plaisir coupable', 'Fierté absolue'],
    ['Truc de pauvre', 'Truc de riche'],
    ['Inutile sur une île déserte', 'Vital sur une île déserte'],
    ['Pire super-pouvoir', 'Meilleur super-pouvoir'],
    ['Sans danger', 'Ça finit aux urgences'],
    ['Truc de boomer', 'Truc d’ado'],
    ['Légal', 'Direct en prison'],
    ['Ça ne vaut rien', 'Je vendrais un rein pour ça'],
    ['Petite honte', 'Honte à vie'],
    ['Talent caché', 'Talent à garder caché'],
    ['Mauvais prénom de chien', 'Super prénom de chien'],
    ['Ça se dit au travail', 'Ça te fait virer'],
    ['Pire métier du monde', 'Métier de rêve'],
    ['À faire sobre', 'À faire après trois verres'],
    ['Méchant de film raté', 'Méchant de film terrifiant'],
    ['On en parle à table', 'On n’en parle surtout pas à table'],
    ['Musique d’enterrement', 'Musique de mariage'],
    ['Animal de compagnie nul', 'Animal de compagnie génial'],
    ['Pas un sport', 'Vrai sport'],
    ['Ça se pardonne', 'Rupture immédiate'],
    ['Normal à 5 ans', 'Normal à 80 ans'],
    ['Surcoté', 'Sous-coté'],
    ['Pas sexy du tout', 'Beaucoup trop sexy'],
    ['Ça n’énerve personne', 'Ça déclenche une dispute de famille'],
    ['Pizza : sacrilège', 'Pizza : chef-d’œuvre'],
    ['Ça sent la rose', 'Ça sent la vieille chaussette'],
    ['Je le fais tous les jours', 'Je ne le ferai jamais'],
    ['Arme ridicule', 'Arme redoutable contre des zombies'],
    ['Facile à cacher', 'Impossible à cacher à ses parents'],
    ['Mauvaise idée', 'Très mauvaise idée'],
    ['Personne ne connaît', 'Même ma grand-mère connaît'],
    ['Ça s’oublie en une heure', 'Ça traumatise à vie'],
    ['Déguisement paresseux', 'Déguisement légendaire'],
    ['Repas de fauché', 'Repas de roi'],
    ['Pas besoin de permis', 'Il faudrait un permis pour ça'],
    ['Phrase de gentil', 'Phrase de psychopathe'],
    ['Vacances de rêve', 'Vacances de cauchemar'],
    ['Ça ne sert qu’une fois', 'Ça sert toute une vie'],
    ['Seul, c’est mieux', 'À plusieurs, c’est mieux'],
    ['Kitsch', 'Très classe'],
    ['Bon pour la santé', 'Ça raccourcit la vie'],
    ['On y croit', 'Gros mensonge'],
    ['Petit caprice', 'Caprice de star'],
    ['Silencieux', 'Réveille tout l’immeuble'],
    ['Mignon', 'Flippant'],
    ['Problème de riche', 'Vrai problème'],
    ['Voisin idéal', 'Voisin infernal'],
    ['Ça passe au cinéma', 'Ça passe à 3 h du matin sur une chaîne perdue'],
    ['Film à voir seul', 'Film à voir avec ses parents'],
    ['Se mange avec les doigts', 'Se mange avec des couverts en argent'],
    ['Croyable', 'Complètement paranormal'],
    ['Bon tatouage', 'Tatouage à regretter'],
    ['Ça se prête', 'Pas touche, c’est à moi'],
    ['Discret dans le métro', 'Tout le wagon te regarde'],
    ['Sent le vécu', 'Sent l’arnaque'],
    ['Survit à tout', 'Meurt au premier courant d’air'],
    ['Ça fait intello', 'Ça fait télé-réalité'],
    ['Bonne résolution facile', 'Bonne résolution abandonnée le 2 janvier'],
    ['Bien français', 'Pas français du tout'],
    ['Ça se vend tout seul', 'Même gratuit, personne n’en veut'],
    ['Compliment', 'Insulte déguisée'],
    ['Bonne dernière phrase', 'Pire dernière phrase avant de mourir'],
    ['Pas de quoi pleurer', 'On sort les mouchoirs'],
    ['Héros', 'Gros lâche'],
  ];
  const BOT = ['une chaussette mouillée', 'un volcan', 'les lundis', 'une raclette', 'un aspirateur à trois heures du matin', 'les vacances au camping', 'un hérisson', 'le métro aux heures de pointe', 'une tronçonneuse', 'un doudou', 'les choux de Bruxelles', 'un feu d’artifice', 'appeler sa prof « maman »', 'un karaoké', 'des Crocs', 'la belle-mère', 'un trampoline', 'un parapluie cassé', 'le fromage qui pue', 'une licorne', 'un tonton qui danse', 'la gastro', 'un jacuzzi', 'les impôts'];
  const ecart = (d) => (d <= 4 ? 4 : d <= 10 ? 3 : d <= 18 ? 2 : 0);
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.axes = U.shuffle(AXES.slice()); this.r = 0; this.tot = c.rounds * P.length; this.turn = U.int(0, P.length - 1); this.next(); }
    next() {
      if (this.r >= this.tot) return this.finish();
      this.r++; this.turn = this.nextTurn(this.turn); this.axe = this.axes[this.r % this.axes.length]; this.cible = U.int(3, 97); this.mot = ''; this.v = {}; this.g2 = {}; this.ph = 'indice'; this.tm = this.cfg.clueTime; this.bt = U.rnd(2, 4); this.info = `Manche ${this.r}/${this.tot}`;
    }
    deviner() { this.ph = 'placer'; this.tm = this.cfg.guessTime; this.bot2 = this.P.map(() => U.rnd(2, 8)); }
    input(i, a) {
      if (a.t === 'mot' && this.ph === 'indice' && i === this.turn) { const m = U.ligne(a.s, 60); if (m) { this.mot = m; this.ev('tick'); this.deviner(); } }
      if (a.t === 'p' && this.ph === 'placer' && i !== this.turn && U.num(a.v)) { this.v[i] = Math.round(U.clamp(a.v, 0, 100)); if (a.ok) { this.g2[i] = 1; this.ev('tick'); } }
    }
    bilan() {
      this.ph = 'bilan'; this.tm = 7; const l = this.active().filter((i) => i !== this.turn); let s = 0;
      for (const i of l) { const p = this.v[i] === undefined ? 0 : ecart(Math.abs(this.v[i] - this.cible)); this.sc[i] += p; s += p; }
      const g = l.length ? Math.round(s / l.length) : 0; this.sc[this.turn] += g; this.gain = g; this.ev('win'); this.say(`${this.P[this.turn].name} gagne ${g} point(s) comme guide`);
    }
    step(dt) {
      this.tm -= dt; const l = this.active().filter((i) => i !== this.turn);
      if (this.ph === 'indice') {
        if (this.bot(this.turn) && (this.bt -= dt) < 0) { this.mot = U.pick(BOT); this.deviner(); } else if (this.tm <= 0) { this.say('Pas d’indice : manche suivante'); this.next(); }
      } else if (this.ph === 'placer') {
        for (const i of l) if (!this.g2[i] && this.bot(i) && (this.bot2[i] -= dt) < 0) { this.v[i] = Math.round(U.clamp(this.cible + U.rnd(-1, 1) * [45, 25, 14][this.cfg.bot], 0, 100)); this.g2[i] = 1; }
        if (this.tm <= 0 || l.every((i) => this.g2[i])) this.bilan();
      } else if (this.tm <= 0) this.next();
    }
    drop(i) { if (i === this.turn && this.ph !== 'bilan') this.next(); }
    view(i) {
      const fin = this.ph === 'bilan';
      return { ph: this.ph, axe: this.axe, mot: this.mot, cible: fin || i === this.turn ? this.cible : -1, v: fin ? this.v : { [i]: this.v[i] }, pret: this.g2[i] ? 1 : 0, ok: Object.keys(this.g2).length, gain: fin ? this.gain : 0, tm: Math.max(0, Math.ceil(this.tm)) };
    }
  }
  GM.engine('longueur', {
    create: (c, P) => new G(c, P), dom: true, nocount: true, hud: 'left', perPlayer: true, hz: 4,
    keys: 'Le guide écrit un indice. Les autres glissent l’aiguille puis valident',
    theme: { bg: '#3b2a20', fg: '#2b1d14', ac: '#e76f51', panel: 'rgba(250,237,210,.96)', font: "'Fredoka',sans-serif", gfont: 'Fredoka:wght@500;700', rad: '18px' },
    client(C) {
      const ecran = GM.ecran(C); let place = 50, manche = '';
      return {
        draw(c, w, h, g) {
          const t = C.ui.querySelector('#tm'); if (t) t.textContent = `${g.tm} s`;
          const guide = C.snap.tu, moi = guide === C.me, m = g.axe.join() + guide; if (m !== manche) { manche = m; place = 50; }
          ecran([g.ph, m, g.mot, g.pret, g.ok], () => {
            const zone = g.cible >= 0 ? [[18, '#f4a261'], [10, '#e9c46a'], [4, '#2a9d8f']].map(([r, col]) => `<i class="zone" style="left:${Math.max(0, g.cible - r)}%;right:${Math.max(0, 100 - g.cible - r)}%;background:${col}"></i>`).join('') : '';
            const pions = g.ph === 'bilan' ? Object.entries(g.v).filter(([, v]) => v !== null).map(([i, v]) => `<b class="pion" style="left:${v}%;--c:${C.P[i].color}">${U.esc(C.name(+i))}</b>`).join('') : '';
            const place2 = g.ph === 'placer' && !moi && C.me >= 0;
            const msg = g.ph === 'indice' ? (moi ? 'La cible est visible pour toi seul : donne un indice !' : `${U.esc(C.name(guide))} cherche un indice…`) : g.ph === 'placer' ? (moi ? 'Ils placent leur aiguille…' : g.pret ? 'Aiguille posée !' : 'Où se trouve cet indice ?') : `Bilan : +${g.gain} pour le guide`;
            return `<div class="feuille radio"><p class="cons">${msg} <em id="tm">${g.tm} s</em></p>${g.mot ? `<div class="indice">« ${U.esc(g.mot)} »</div>` : ''}<div class="cadran">${zone}${pions}</div>${place2 ? `<input type="range" name="r" min="0" max="100" value="${g.v[C.me] ?? place}" ${g.pret ? 'disabled' : ''}>` : ''}<div class="bouts"><span>${U.esc(g.axe[0])}</span><span>${U.esc(g.axe[1])}</span></div>${place2 && !g.pret ? '<button type="button" class="go">Valider</button>' : ''}${g.ph === 'indice' && moi ? '<form><input name="m" maxlength="60" autocomplete="off" placeholder="Ton indice"><button class="go">Envoyer</button></form>' : ''}</div>`;
          }, (ui, mem) => {
            const f = ui.querySelector('form'); if (f) { if (!C.touch) f.querySelector('input').focus(); f.onsubmit = (e) => { e.preventDefault(); const v = f.querySelector('input').value.trim(); if (v) { C.send({ t: 'mot', s: v }); mem.m = ''; } }; }
            const r = ui.querySelector('input[type=range]'); if (!r) return; r.value = place; r.oninput = () => { place = +r.value; C.send({ t: 'p', v: place }); };
            const b = ui.querySelector('.feuille > .go'); if (b) b.onclick = () => C.send({ t: 'p', v: +r.value, ok: 1 });
          });
        },
      };
    },
  });
})();
