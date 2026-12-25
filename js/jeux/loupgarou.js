/* Loup-garou (modes Classique et Lune Rousse) : nuits, votes, morts en chaîne et victoires. Les cartes et leur écran de choix sont dans loupgarou-cartes.js.
   Tout se décide chez l'hôte ; chaque joueur ne reçoit que ce qu'il a le droit de savoir. Habillage : village de conte, parchemin et feu de camp. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, LG = GM.LG;
  const ORDRE = [['voleur'], ['chien'], ['cupidon'], ['enfant'], ['masques'], ['fouine'], ['salvateur'], ['voyante'], ['renard'], ['corbeau'], ['loups', 'fille'], ['infect'], ['grand'], ['mere'], ['blanc'], ['sorciere'], ['flute']];
  const ENSEMBLE = [['voleur'], ['chien', 'cupidon', 'enfant', 'masques'], ['fouine', 'salvateur', 'voyante', 'renard', 'corbeau', 'flute', 'loups', 'fille'], ['infect', 'grand', 'mere', 'blanc'], ['sorciere']];
  /** Masques possibles du Saltimbanque : des pouvoirs qui tiennent en une nuit et un jour. */
  const MASQUES = ['voyante', 'chasseur', 'salvateur', 'renard', 'corbeau', 'fille', 'ours', 'chevalier', 'bouc', 'juge', 'forgeron', 'fouine'];
  const LIES = { soeurs: 1, freres: 1, jumeaux: 1 }, VILLAGE = (id) => LG.de({ mode: 'lune' }).C[id][1] === 'village'; // les camps sont les mêmes dans les deux modes
  const CAUSE = { nuit: 'retrouvé mort ce matin', vote: 'éliminé par le village', amour: 'mort de chagrin', jumeau: 'suit son jumeau dans la mort', chasseur: 'abattu par le Chasseur', bouc: 'le bouc paie pour tous', forge: 'abattu par le Forgeron', fouine: 'est entrée dans la mauvaise maison', parti: 'a quitté le village' };

  class G extends GM.Base {
    constructor(c, P) {
      super(c, P); this.L = LG.de(c); const d = this.L.distribuer(c, P.length); this.role = d.roles; this.trop = d.trop; this.cartes = d.cartes; this.debut = this.role.slice();
      this.vie = P.map(() => true); this.loupE = P.map(() => false); this.vole = P.map(() => false); this.notes = P.map(() => []); this.sait = P.map(() => ({})); this.montre = P.map(() => ''); this.votePlus = P.map(() => false); this.charme = P.map(() => false); this.modele = P.map(() => -1); this.muets = new Set(); this.demain = new Set();
      this.nuit = 0; this.maire = -1; this.couple = []; this.pot = { vie: 1, mort: 1 }; this.ancienTouche = false; this.sansPouvoir = false; this.infectUse = false; this.loupMort = false; this.flair = true; this.jugeUse = false; this.protege = -1; this.rouille = -1; this.corb = -1; this.file = []; this.q = P.map(() => []); this.msg = []; this.acc = P.map(() => -1); this.v = {}; this.annonce = [];
      this.role.forEach((r, i) => { if (LIES[r]) this.role.forEach((x, j) => { if (x === r && j !== i) this.sait[i][j] = r; }); if (r === 'fille' && c.fille === 'complet') this.role.forEach((x, j) => { if (this.L.estLoup(x)) this.sait[i][j] = 'loup'; }); });
      this.masque = P.map(() => ''); this.choc = P.map(() => false); this.campFixe = P.map(() => ''); this.eteint = []; this.fouineUse = false; this.fouineMort = -1; this.cond = null; this.apprUse = false; this.scen = this.L.scen(c[this.L.CLE]);
      this.troupe = this.cartes.includes('masques') ? U.shuffle(MASQUES.filter((r) => !this.cartes.includes(r) && !(r === 'fille' && c.fille === 'complet'))).slice(0, 3) : [];
      this.ph = 'cartes'; this.tm = 12; this.info = '';
    }
    /* ---------- Qui est quoi ---------- */
    n(i) { return this.P[i].name; }
    /** Nom d'une carte dans le mode joué. */
    nc(id) { return this.L.C[id][0]; }
    loup(i) { return this.loupE[i] || this.L.estLoup(this.role[i]); }
    vivants() { return this.P.map((_, i) => i).filter((i) => this.vie[i]); }
    /** Pouvoir du moment : le masque du Saltimbanque, sinon la carte. */
    pv(i) { return this.masque[i] || this.role[i]; }
    camp(i) { if (this.campFixe[i]) return this.campFixe[i]; const r = this.role[i]; if (r === 'blanc') return 'blanc'; if (this.loup(i)) return 'loups'; if (r === 'flute') return 'flute'; return r === 'ange' && this.angeActif() ? 'ange' : 'village'; }
    angeActif() { return this.nuit <= 1; }
    /** Joueurs vivants qui ont cette carte et encore leur pouvoir. */
    a(r) { return this.sansPouvoir && VILLAGE(r) ? [] : this.vivants().filter((i) => this.pv(i) === r); }
    voisins(i) { const N = this.P.length, l = []; for (const s of [-1, 1]) { let j = i; do j = (j + s + N) % N; while (!this.vie[j] && j !== i); if (j !== i && !l.includes(j)) l.push(j); } return l; }
    note(i, t) { this.notes[i].push(t); }
    amoureux(i) { const k = this.couple.indexOf(i); return k < 0 ? -1 : this.couple[1 - k]; }
    /** Couple de deux camps différents, réglé pour gagner seul. */
    maudits() { const [a, b] = this.couple; return this.couple.length === 2 && this.cfg.couple === 'seuls' && this.camp(a) !== this.camp(b); }

    /* ---------- Nuit ---------- */
    coucher() {
      this.nuit++; this.muets = this.demain; this.demain = new Set(); this.info = `Nuit ${this.nuit}`; this.jour = false; this.vic = this.vic2 = this.vicB = this.poison = -1; this.sauve = this.infecte = false; this.avant = this.protege; this.protege = -1; this.corb = -1; this.espion = -1; this.prise = -1; this.acc = this.P.map(() => -1); this.lv = {}; this.fouineMort = -1; this.masque = this.P.map(() => ''); this.mourra = this.rouille; this.rouille = -1;
      this.pas = (this.cfg.nuits === 'ordre' ? ORDRE : ENSEMBLE).slice(); this.ev('tock'); this.etape();
    }
    qui(k) {
      const un = this.nuit === 1; switch (k) {
        case 'voleur': { const l = this.vivants().filter((i) => this.role[i] === 'voleur' || this.vole[i]); return this.cfg.voleur === 'chaque' ? l : un ? l : []; }
        case 'chien': case 'cupidon': case 'enfant': return un ? this.a(k) : [];
        case 'mere': return this.nuit <= 2 ? this.a(k) : []; case 'fouine': return this.fouineUse ? [] : this.a(k); case 'masques': return this.troupe.length ? this.a(k) : [];
        case 'loups': return this.vivants().filter((i) => this.loup(i)); case 'renard': return this.flair ? this.a(k) : []; case 'fille': return this.cfg.fille === 'complet' ? [] : this.a(k);
        case 'infect': return this.infectUse || this.vic < 0 ? [] : this.a(k); case 'grand': return this.loupMort ? [] : this.a(k); case 'blanc': return this.cfg.blanc === 'chaque' || this.nuit % 2 === 0 ? this.a(k).filter(() => this.vivants().some((j) => this.loup(j) && this.role[j] !== 'blanc')) : [];
        case 'sorciere': return this.pot.vie || this.pot.mort ? this.a(k) : []; case 'flute': return this.a(k).filter((i) => !this.loupE[i]); default: return this.a(k);
      }
    }
    etape() {
      this.q = this.P.map(() => []); this.bq = this.P.map(() => U.rnd(2, 6)); this.pasMin = U.rnd(3.5, 6);
      while (this.pas.length) { const ks = this.pas.shift(); let n = 0; for (const k of ks) for (const i of this.qui(k)) { const q = this.question(k, i); if (q) { this.q[i].push(q); n++; } } this.ks = ks.filter((k) => this.q.some((l) => l.some((x) => x.k === k))); if (n) { this.ph = 'nuit'; this.tm = this.cfg.nuit; return; } if (this.cfg.nuits === 'ordre' && !(ks[0] === 'mere' && this.nuit > 2) && ((!this.cfg.reveler && ks.some((k) => this.cartes.includes(k))) || this.eteint.some(([i, r]) => this.vie[i] && ks.includes(r))) && (this.nuit === 1 || !['chien', 'cupidon', 'enfant'].includes(ks[0]))) { this.ph = 'nuit'; this.ks = ks; this.tm = this.pasMin; return; } } // carte morte et cachée, ou pouvoir perdu : on l'appelle quand même
      this.matin();
    }
    question(k, i) {
      const V = this.vivants(), autres = V.filter((j) => j !== i), un = (cib, min, x) => (cib.length ? { k, min: min === undefined ? 1 : min, max: 1, cib, x } : null);
      switch (k) {
        case 'voleur': return this.cfg.voleur === 'cartes' ? (this.trop.length ? { k, opt: this.trop.every(this.L.estLoup) ? [0, 1] : [-1, 0, 1], x: this.trop } : null) : un(autres, 0); case 'chien': return { k, opt: [0, 1] };
        case 'cupidon': { const l = this.cfg.cupSoi ? V : autres; return { k, min: 2, max: 2, cib: l }; } case 'salvateur': return un((this.cfg.salvSoi ? V : autres).filter((j) => j !== this.avant)); case 'voyante': case 'enfant': return un(autres); case 'renard': case 'corbeau': case 'fouine': return un(autres, 0); case 'mere': return un(V, 0); case 'masques': return { k, opt: [-1, ...this.troupe.map((_, n) => n)], x: this.troupe.slice() };
        case 'loups': return un(V.filter((j) => !this.loup(j))); case 'fille': return { k, opt: [0, 1] }; case 'infect': return { k, opt: [0, 1], x: this.vic }; case 'grand': return un(V.filter((j) => !this.loup(j) && j !== this.vic), 0); case 'blanc': return un(autres.filter((j) => this.loup(j)), 0);
        case 'sorciere': { const x = this.pot.vie && this.vic >= 0 && !this.infecte && (this.cfg.sorSoi || this.vic !== i) ? this.vic : -1; return { k, min: 0, max: this.pot.mort ? 1 : 0, cib: this.pot.mort ? autres : [], x, opt: x >= 0 ? [0, 1] : null }; }
        case 'flute': { const l = autres.filter((j) => !this.charme[j]); return l.length ? { k, min: Math.min(2, l.length), max: 2, cib: l } : null; } default: return null;
      }
    }
    /** Réponse de i à sa question en cours. o : option, c : joueurs désignés. */
    repond(i, k, c, o) {
      const q = this.q[i][0]; if (!q || q.k !== k) return false; c = Array.isArray(c) ? [...new Set(c)] : []; if (q.cib ? !(c.length >= q.min && c.length <= q.max && c.every((j) => q.cib.includes(j))) : c.length) return false; if (q.opt && !q.opt.includes(o)) return false;
      const j = c.length ? c[0] : -1;
      if (k === 'loups') { this.lv[i] = j; this.ev('tick'); return true; } // la question reste ouverte jusqu'à l'accord de la meute
      this.q[i].shift(); this[`f_${k}`](i, j, o, c); if (this.over) return true; if (this.ph === 'choix' && !this.cond) { if (this.montrerApres) { this.montrerApres = false; this.montrer(this.suite); } else this.repli(); } return true;
    }
    f_voleur(i, j, o) {
      this.vole[i] = true; if (this.cfg.voleur === 'cartes') { if (o >= 0) { const r = this.role[i]; this.role[i] = this.trop[o]; this.trop[o] = r; this.note(i, `Tu as pris la carte ${this.nc(this.role[i])}.`); } else { this.role[i] = 'villageois'; this.note(i, 'Tu n’as rien pris : tu es un simple villageois.'); } return; }
      if (j < 0) return; this.role[i] = this.role[j]; this.loupE[i] = this.loupE[j]; this.role[j] = 'villageois'; this.loupE[j] = false; this.vole[j] = false; this.note(i, `Tu as volé la carte de ${this.n(j)} : ${this.nc(this.role[i])}.`); this.note(j, 'On t’a volé ta carte ! Tu es maintenant un simple villageois.');
    }
    f_masques(i, j, o) { if (o < 0) return; this.masque[i] = this.troupe[o]; this.troupe.splice(o, 1); this.note(i, `Tu portes le masque : ${this.nc(this.masque[i])}, jusqu’à la prochaine nuit.`); }
    f_fouine(i, j) {
      if (j < 0) return; this.fouineUse = true; this.vues = this.vues && this.vuesN === this.nuit ? this.vues : []; this.vuesN = this.nuit; this.vues.push(j); this.sait[i][j] = this.loupE[j] ? 'loup' : this.role[j]; this.note(i, `Chez ${this.n(j)} : ${this.nc(this.sait[i][j])}.`);
      if (this.loup(j)) { this.fouineMort = i; this.note(i, 'Un loup ! Tu ne ressortiras pas de cette maison.'); return; }
      const cib = this.vivants().filter((x) => x !== i && !this.vues.includes(x)); if (cib.length) { this.q[i].push({ k: 'fouine', min: 0, max: 1, cib, x: this.vues.length }); this.tm = Math.max(this.tm, 12); }
    }
    f_mere(i, j) {
      if (j < 0) return; const r = this.role[j], perd = VILLAGE(r) && !['villageois', 'vv'].includes(r) && !this.loup(j) && !this.choc[j] && !this.votePlus[j]; this.note(i, `Nuit ${this.nuit} : ta brume entoure ${this.n(j)}.`);
      if (perd) { this.eteint.push([j, r]); this.role[j] = 'villageois'; this.masque[j] = ''; } this.note(j, perd ? 'La brume de la Louve t’a touché : tu perds ton pouvoir, tu es un simple villageois.' : 'La brume de la Louve t’a touché, mais elle ne te prend rien.');
    }
    f_chien(i, j, o) { if (o) this.loupE[i] = true; this.note(i, o ? 'Tu as choisi le camp des loups.' : 'Tu as choisi le village.'); }
    f_cupidon(i, j, o, c) { this.couple = c; for (const x of c) this.note(x, `Tu es amoureux de ${this.n(this.amoureux(x))}. Tu vois sa carte à sa place, il voit la tienne. Si l’un meurt, l’autre aussi.`); if (!c.includes(i)) this.note(i, `Tu as uni ${this.n(c[0])} et ${this.n(c[1])}.`); }
    f_enfant(i, j) { this.modele[i] = j; this.note(i, `Ton modèle est ${this.n(j)}.`); }
    f_salvateur(i, j) { this.protege = j; this.note(i, `Nuit ${this.nuit} : tu protèges ${this.n(j)}.`); }
    f_voyante(i, j) { if (this.cfg.voyante === 'camp') { this.sait[i][j] = this.loup(j) ? '+loup' : '+sage'; this.note(i, `${this.n(j)} ${this.loup(j) ? 'est un loup !' : 'n’est pas un loup.'}`); } else { this.sait[i][j] = this.loupE[j] ? 'loup' : this.role[j]; this.note(i, `${this.n(j)} est ${this.nc(this.sait[i][j])}.`); } }
    f_renard(i, j) { if (j < 0) return; const l = [j, ...this.voisins(j)].filter((x, k, t) => t.indexOf(x) === k), oui = l.some((x) => this.loup(x)); this.note(i, `${l.map((x) => this.n(x)).join(', ')} : ${oui ? 'au moins un loup !' : 'aucun loup.'}`); if (!oui && this.cfg.renard) { this.flair = false; this.note(i, 'Tu as perdu ton flair.'); } }
    f_corbeau(i, j) { this.corb = j; if (j >= 0) this.note(i, `Tu accuses ${this.n(j)}.`); }
    f_fille(i, j, o) {
      if (!o) return; if (Math.random() * 100 < this.cfg.filleRisque) { this.prise = i; this.note(i, 'Aïe, les loups t’ont vue !'); return; } this.espion = i; const L = this.vivants().filter((x) => this.loup(x)), S = this.vivants().filter((x) => !this.loup(x) && x !== i);
      if (this.cfg.fille === 'murmures') { this.note(i, `Tu entends murmurer ${L.length} loup${L.length > 1 ? 's' : ''}.`); return; } if (S.length) { const d = U.shuffle([U.pick(L), U.pick(S)]); this.note(i, `Une silhouette… L’un des deux est un loup : ${this.n(d[0])} ou ${this.n(d[1])}.`); }
    }
    f_infect(i, j, o) { if (o) { this.infecte = this.infectUse = true; this.note(i, `Tu as infecté ${this.n(this.vic)}.`); } }
    f_grand(i, j) { this.vic2 = j; } f_blanc(i, j) { this.vicB = j; }
    f_sorciere(i, j, o) { if (o) { this.sauve = true; this.pot.vie = 0; this.note(i, `Tu as sauvé ${this.n(this.vic)}.`); } if (j >= 0 && !(o && !this.cfg.sorDeux)) { this.poison = j; this.pot.mort = 0; this.note(i, `Tu as empoisonné ${this.n(j)}.`); } }
    f_flute(i, j, o, c) { for (const x of c) { this.charme[x] = true; this.note(x, 'Une mélodie t’a envoûté.'); } }
    /** La meute a-t-elle fini ? Tous d'accord, ou plus de temps : la majorité l'emporte. */
    meute(force) {
      const L = this.vivants().filter((i) => this.q[i].some((q) => q.k === 'loups')); if (!L.length) return; const v = L.map((i) => this.lv[i]).filter((x) => x !== undefined); if (!force && (v.length < L.length || new Set(v).size > 1)) return;
      const n = {}; v.forEach((x) => { n[x] = (n[x] || 0) + 1; }); const m = Math.max(0, ...Object.values(n)), t = Object.keys(n).filter((x) => n[x] === m).map(Number); this.vic = t.length ? U.pick(t) : U.pick(this.q[L[0]].find((q) => q.k === 'loups').cib); for (const i of L) { this.q[i] = this.q[i].filter((q) => q.k !== 'loups'); this.note(i, `Nuit ${this.nuit} : la meute choisit ${this.n(this.vic)}.`); }
    }
    finEtape(force) {
      this.meute(force); if (force) for (const i of this.vivants()) while (this.q[i].length) this.auto(i, this.bot(i)); if (this.q.some((l) => l.length)) return;
      if (this.ks.includes('loups') && this.prise >= 0 && this.vie[this.prise]) { this.vic = this.prise; for (const i of this.vivants()) if (this.loup(i)) this.note(i, `${this.n(this.prise)} vous espionnait : la meute change de victime !`); this.prise = -1; }
      if (this.pasMin <= 0) this.etape();
    }
    /** Lever du jour : qui est mort ? */
    matin() {
      this.jour = true; this.q = this.P.map(() => []); this.info = `Jour ${this.nuit}`; const M = []; this.annonce = []; this.rumeur = [];
      const attaque = (j) => { if (j < 0 || !this.vie[j] || this.protege === j) return; if (this.role[j] === 'ancien' && !this.ancienTouche) { this.ancienTouche = true; return; } if (this.role[j] === 'cire' && !this.choc[j] && !this.sansPouvoir) { this.choc[j] = true; this.montre[j] = 'cire'; this.rumeur.push(`Les loups ont dévoré… un double en cire ! ${this.n(j)} est le Cirier : sous le choc, il ne parle plus, mais il vote.`); return; } M.push([j, 'loups']); };
      if (this.infecte && this.vic >= 0 && this.protege !== this.vic) { this.loupE[this.vic] = true; this.note(this.vic, 'Tu as été infecté : tu es maintenant un loup-garou, et tu gardes tes pouvoirs.'); } else if (!this.sauve) attaque(this.vic); attaque(this.vic2);
      if (this.vicB >= 0) M.push([this.vicB, 'blanc']); if (this.poison >= 0) M.push([this.poison, 'poison']); if (this.fouineMort >= 0) M.push([this.fouineMort, 'fouine']); if (this.mourra >= 0 && this.vie[this.mourra]) M.push([this.mourra, 'rouille']);
      if (this.nuit === 1 && this.cfg.ange === 'tour') { const x = M.find(([j]) => this.role[j] === 'ange'); if (x) { this.vie[x[0]] = false; return this.gagner('L’Ange déchu a trouvé la mort : il gagne !', [x[0]]); } }
      for (const [j, c] of M) this.mourir(j, c); const O = this.a('ours')[0]; if (O !== undefined) this.rumeur.push([O, ...this.voisins(O)].some((j) => this.loup(j)) ? 'L’ours grogne ! Un loup est tout près de son maître.' : 'L’ours dort paisiblement.'); if (this.corb >= 0 && this.vie[this.corb]) this.rumeur.push(`Le Corbeau accuse ${this.n(this.corb)} : +${this.cfg.corbeau} voix.`);
      this.montrer('jour', !M.length ? 'Cette nuit, personne n’est mort.' : '');
    }
    montrer(suite, t) { this.ph = 'aube'; this.titre = t || ''; this.suite = suite; this.tm = 3.5 + this.annonce.length * 1.8 + (this.rumeur || []).length * 1.5; this.ev(this.annonce.length ? 'bad' : 'pick'); }
    mourir(i, cause) {
      if (!this.vie[i]) return; this.vie[i] = false; this.q[i] = []; const r = this.role[i], p = this.pv(i); this.montre[i] = this.loupE[i] && !this.L.estLoup(r) ? `${r}+` : r; this.annonce.push([i, CAUSE[cause] ? cause : 'nuit']); if (this.loup(i)) this.loupMort = true;
      if (r === 'ancien' && this.cfg.ancien && ['vote', 'poison', 'chasseur'].includes(cause)) { this.sansPouvoir = true; this.rumeur.push(`Le village a tué son ${this.nc('ancien')} : les villageois perdent leurs pouvoirs !`); }
      if (p === 'forgeron' && cause === 'loups' && !this.sansPouvoir) this.file.push({ k: 'forge', i }); if (p === 'chasseur' && !this.sansPouvoir && cause !== 'parti' && (cause !== 'poison' || this.cfg.chasseur)) this.file.push({ k: 'chasseur', i }); if (p === 'bouc' && cause === 'bouc') this.file.push({ k: 'bouc', i }); if (this.maire === i) { this.maire = -1; if (cause === 'parti') { const V = this.vivants(); if (V.length) { this.maire = U.pick(V); this.say(`${this.n(this.maire)} devient capitaine`); } } else this.file.push({ k: 'maire', i }); }
      if (p === 'chevalier' && cause === 'loups' && !this.sansPouvoir) { const N = this.P.length; for (let k = 1; k < N; k++) { const j = (i + k) % N; if (this.vie[j] && this.loup(j)) { this.rouille = j; break; } } }
      this.vivants().forEach((j) => { if (this.modele[j] === i && this.role[j] === 'enfant' && !this.loupE[j]) { this.loupE[j] = true; this.note(j, 'Ton modèle est mort : tu deviens loup-garou.'); } });
      const am = this.amoureux(i); if (am >= 0) this.mourir(am, 'amour'); if (r === 'jumeaux' && this.cfg.jumeaux) this.role.forEach((x, j) => { if (x === 'jumeaux' && this.debut[j] === 'jumeaux') this.mourir(j, 'jumeau'); });
    }
    /* ---------- Suites d'une mort : chasseur, capitaine, bouc ---------- */
    repli() {
      this.q = this.P.map(() => []); if (this.over) return; while (this.file.length) {
        const f = this.file.shift(), V = this.vivants(); if (this.P[f.i].out || !V.length) { if (f.k === 'maire' && V.length) this.maire = U.pick(V); continue; }
        if (f.k === 'forge') { f.cib = V.filter((j) => this.loup(j)); if (!f.cib.length) continue; }
        const q = f.k === 'forge' ? { k: 'forge', min: 1, max: 1, cib: f.cib } : f.k === 'bouc' ? { k: 'bouc', min: 0, max: V.length - 1, cib: V } : f.k === 'tranche' ? { k: 'tranche', min: 1, max: 1, cib: f.cib } : { k: f.k, min: f.k === 'maire' ? 1 : 0, max: 1, cib: V }; this.q[f.i] = [q]; this.bq[f.i] = U.rnd(2, 4); this.agit = f.i; this.ph = 'choix'; this.tm = Math.min(30, this.cfg.nuit); return;
      }
      if (this.gagne()) return; const s = this.suite; if (s === 'nuit') this.coucher(); else if (s === 'second') this.voter(null, `Le ${this.nc('juge')} demande un deuxième vote !`); else if (this.cfg.maire && this.maire < 0 && this.nuit === 1) { this.ph = 'election'; this.debutVote(); } else this.debattre();
    }
    f_chasseur(i, j) { this.annonce = []; this.rumeur = []; if (j < 0) return; this.mourir(j, 'chasseur'); this.montrerApres = true; }
    f_forge(i, j) { this.annonce = []; this.rumeur = []; this.mourir(j, 'forge'); this.montrerApres = true; }
    f_maire(i, j) { this.maire = j; this.say(`${this.n(j)} devient capitaine`); }
    f_bouc(i, j, o, c) { this.demain = new Set(c); if (c.length) this.say(`Demain, ne voteront pas : ${c.map((x) => this.n(x)).join(', ')}`); }
    f_tranche(i, j) { this.juger(j, this.suite); }
    /* ---------- Condamné, mais pas encore dévoilé : l'Apprentie peut prendre sa carte ---------- */
    juger(j, apres) {
      this.annonce = []; this.rumeur = []; if (this.montre[j] || this.apprUse || !this.cartes.includes('apprentie')) return this.executer(j, apres);
      const A = this.a('apprentie').filter((i) => i !== j && this.amoureux(i) !== j && !this.P[i].out)[0]; this.q = this.P.map(() => []); this.cond = { j, apres }; this.ph = 'choix'; this.agit = A === undefined ? -1 : A; this.tm = A === undefined ? U.rnd(3, 8) : 15; // sans Apprentie, on attend quand même : rien ne la trahit
      if (A !== undefined) { this.q[A] = [{ k: 'apprentie', opt: [0, 1], x: j }]; this.bq[A] = U.rnd(3, 7); }
    }
    executer(j, apres) { this.cond = null; this.condamner(j); if (this.over) return; this.montrer(apres, ''); this.sentence = 1; }
    f_apprentie(i, x, o) {
      const { j, apres } = this.cond, r = this.role[j]; if (o) {
        this.apprUse = true; this.campFixe[j] = this.camp(j); this.role[i] = r; this.loupE[i] = this.loupE[j]; this.modele[i] = this.modele[j]; this.role[j] = 'apprentie'; this.loupE[j] = false; this.masque[i] = this.masque[j] = '';
        if (r === 'ancien') this.ancienTouche = false; if (r === 'renard') this.flair = true; if (r === 'sorciere') this.pot = { vie: 1, mort: 1 }; if (r === 'juge') this.jugeUse = false; if (r === 'fouine') this.fouineUse = false; // un pouvoir repris est remis à neuf
        this.sait.forEach((s) => { delete s[i]; delete s[j]; }); if (LIES[r]) this.role.forEach((q, k) => { if (q === r && k !== i) { this.sait[i][k] = r; this.sait[k][i] = r; } });
        this.note(i, `Tu as pris la carte de ${this.n(j)} : ${this.loupE[i] && !this.L.estLoup(r) ? `${this.nc(r)}, passé chez les loups` : this.nc(r)}.`); this.rumeur.push(`${this.n(i)} était l’Apprentie : elle emporte la carte de ${this.n(j)} sans la montrer.`);
      } this.executer(j, apres);
    }
    /* ---------- Jour ---------- */
    debattre() { this.ph = 'debat'; this.pret = {}; this.acc = this.P.map(() => -1); this.tm = this.vivants().some((i) => !this.bot(i)) ? this.cfg.talk : 4; this.bq = this.P.map(() => U.rnd(2, Math.min(25, Math.max(4, this.tm * 0.4)))); }
    debutVote() { this.v = {}; this.tm = this.cfg.vote; this.bq = this.P.map(() => U.rnd(2, 9)); this.pasMin = 1; }
    voter(cib, t) { this.ph = 'vote'; this.cib = cib; this.motif = t || ''; this.debutVote(); }
    electeurs() { return this.vivants().filter((i) => this.ph === 'election' || (!this.votePlus[i] && !this.muets.has(i))); }
    depouille() {
      const n = {}, l = this.electeurs(); for (const i of l) { const j = this.v[i]; if (j === undefined || j < 0) continue; n[j] = (n[j] || 0) + (this.ph === 'vote' && this.maire === i ? 2 : 1); } if (this.ph === 'vote' && this.corb >= 0 && this.vie[this.corb] && (!this.cib || this.cib.includes(this.corb))) n[this.corb] = (n[this.corb] || 0) + this.cfg.corbeau;
      const m = Math.max(0, ...Object.values(n)), t = m ? Object.keys(n).filter((x) => n[x] === m).map(Number) : []; this.voix = n; return t;
    }
    finVote() {
      const t = this.depouille(); if (this.ph === 'election') { this.maire = U.pick(t.length ? t : this.vivants()); this.vus = Object.assign({}, this.v); this.annonce = []; this.rumeur = [`${this.n(this.maire)} est élu capitaine : sa voix compte double.`]; this.montrer('jour'); this.elu = 1; return; }
      this.vus = Object.assign({}, this.v); this.annonce = []; this.rumeur = []; let titre = ''; const juge = this.jugera; this.jugera = false; const apres = juge ? 'second' : 'nuit';
      if (t.length === 1) { this.corb = -1; return this.juger(t[0], apres); } if (t.length > 1) {
        const B = this.a('bouc')[0]; if (B !== undefined) this.mourir(B, 'bouc'); else if (this.cfg.egalite === 'second' && !this.cib) { this.corb = -1; this.jugera = juge; return this.voter(t, `Égalité ! Nouveau vote entre ${t.map((j) => this.n(j)).join(' et ')}.`); } else if (this.cfg.egalite === 'maire' && this.maire >= 0) { this.suite = apres; this.file.push({ k: 'tranche', i: this.maire, cib: t }); return this.repli(); } else titre = 'Égalité : personne n’est éliminé.';
      } else titre = 'Personne n’a été désigné.';
      this.corb = -1; if (this.over) return; this.montrer(apres, titre); this.sentence = 1;
    }
    condamner(j) {
      if (!this.vie[j]) return; const r = this.role[j]; if (r === 'ange' && !this.loupE[j] && this.nuit === 1) { this.vie[j] = false; return this.gagner('Le village a exaucé l’Ange déchu : il gagne !', [j]); }
      if (r === 'idiot' && !this.votePlus[j] && !this.sansPouvoir) { this.votePlus[j] = true; this.montre[j] = 'idiot'; this.rumeur.push(`${this.n(j)} est ${this.L.lune ? 'le Bouffon' : 'l’Idiot du village'} ! On le laisse en vie, mais il ne votera plus.`); if (this.maire === j) { this.maire = -1; this.file.push({ k: 'maire', i: j }); } return; } this.mourir(j, 'vote');
    }
    input(i, a) {
      if (a.t === 'dire') return this.dire(i, a.s); if (a.t === 'r') { this.repond(i, a.k, a.c, a.o); return; } if (this.P[i].out || !this.vie[i]) return;
      if (a.t === 'pret' && (this.ph === 'debat' || this.ph === 'cartes')) { this.pret = this.pret || {}; this.pret[i] = 1; if (this.vivants().every((j) => this.bot(j) || this.pret[j])) this.tm = Math.min(this.tm, 0.5); this.ev('tick'); }
      if (a.t === 'acc' && this.ph === 'debat' && Number.isInteger(a.v) && a.v !== i && this.vie[a.v]) { this.acc[i] = this.acc[i] === a.v ? -1 : a.v; this.ev('tick'); }
      if (a.t === 'v' && (this.ph === 'vote' || this.ph === 'election') && this.electeurs().includes(i) && Number.isInteger(a.v) && (a.v === -1 || (this.vie[a.v] && (this.ph === 'election' || a.v !== i) && (this.ph === 'election' || !this.cib || this.cib.includes(a.v))))) { this.v[i] = a.v; this.ev('tick'); }
      if (a.t === 'juge' && this.ph === 'vote' && this.a('juge').includes(i) && !this.jugeUse) { this.jugeUse = this.jugera = true; this.note(i, 'Un deuxième vote suivra celui-ci.'); }
    }
    /* ---------- Paroles secrètes : meute, fratries, cimetière ---------- */
    canal(i) { if (i < 0) return ''; if (!this.vie[i]) return 'm'; if (this.ph !== 'nuit') return ''; if (this.loup(i)) return 'l'; return LIES[this.role[i]] ? this.role[i] : ''; }
    dire(i, s) { const c = this.canal(i), t = U.ligne(s, 120); if (!c || !t) return; this.msg.push([c, i, t]); if (this.msg.length > 60) this.msg.shift(); }
    /** Le chat du salon est coupé la nuit et pour les morts (js/main.js). */
    muet(i) { if (this.over) return ''; if (this.vie[i] && this.choc[i] && this.role[i] === 'cire') return 'Tu es sous le choc : plus un mot jusqu’à la fin. Il te reste les réactions et ton vote.'; if (!this.cfg.silence) return ''; if (!this.vie[i]) return 'Les morts ne parlent plus au village. Écris dans le cimetière, à l’écran.'; return this.ph === 'nuit' ? 'Chut, le village dort. Le chat rouvre au matin.' : ''; }
    messages(i) {
      const c = this.canal(i), mort = i >= 0 && !this.vie[i], esp = i >= 0 && i === this.espion && this.cfg.fille === 'murmures' && this.ph === 'nuit';
      return this.msg.filter(([k]) => k === c || (mort && this.cfg.morts) || (k === 'l' && i >= 0 && this.vie[i] && this.loup(i)) || (esp && k === 'l')).slice(-14).map(([k, j, t]) => (esp && k === 'l' && !this.loup(i) ? ['e', -1, t.split(' ').map((w, x) => ((w.length * 7 + x) % 3 ? w : '…')).join(' ')] : [k, j, t]));
    }
    /* ---------- Robots ---------- */
    suspect(i, cib) {
      const l = cib.filter((j) => j !== i && j !== this.amoureux(i)); if (!l.length) return cib.length ? U.pick(cib) : -1; const S = this.sait[i], w = l.filter((j) => /loup|infect|grand|mere|blanc/.test(S[j] || '') && !/village/.test(S[j] || '')), lv = this.lvl(i); const cotes = l.map((j) => this.acc.filter((x) => x === j).length + Object.values(this.v).filter((x) => x === j).length), top = l[cotes.indexOf(Math.max(...cotes))];
      if (this.loup(i)) { const s = l.filter((j) => !this.loup(j)); if (!s.length) return this.role[i] === 'blanc' ? U.pick(l) : -1; return Math.max(...cotes) && s.includes(top) && Math.random() < 0.6 ? top : U.pick(s); } if (w.length) return w[0];
      const flou = l.filter((j) => !S[j] && this.montre[j] !== 'idiot'); if (Math.random() < [0, 0.1, 0.24][lv]) { const v = flou.filter((j) => this.loup(j)); if (v.length) return U.pick(v); } if (Math.max(...cotes) && !S[top] && Math.random() < 0.5) return top; return U.pick(flou.length ? flou : l);
    }
    /** Répond à la place de i : robot, ou joueur qui a laissé passer le temps (il ne fait alors que le nécessaire). */
    auto(i, b) {
      const q = this.q[i][0], k = q.k, cib = (q.cib || []).slice(), r = (l) => (l.length ? [U.pick(l)] : []); let c = [], o = q.opt ? q.opt[0] : undefined;
      if (!b) { c = U.shuffle(cib).slice(0, q.min); if (k === 'voleur' && q.opt) o = q.opt[0]; if (!this.repond(i, k, c, o)) this.q[i].shift(); return; }
      if (k === 'loups') { const v = Object.entries(this.lv).filter(([j]) => !this.P[j].out).map(([j, x]) => [this.P[j].type === 'bot' ? 0 : 1, x]).sort((x, y) => y[0] - x[0]), l = cib.filter((j) => j !== this.amoureux(i)); c = [v.length ? v[0][1] : U.pick(l.length ? l : cib)]; }
      else if (k === 'cupidon' || k === 'flute') c = U.shuffle(cib).slice(0, q.max); else if (k === 'voyante') { const l = cib.filter((j) => !this.sait[i][j]); c = r(l.length ? l : cib); } else if (k === 'voleur') { if (q.opt) o = U.pick(q.opt); else c = Math.random() < 0.7 ? r(cib) : []; } else if (k === 'masques') o = U.pick(q.opt); else if (k === 'apprentie') o = Math.random() < 0.5 ? 1 : 0; else if (k === 'fouine') { const l = cib.filter((j) => !this.sait[i][j]); c = Math.random() < 0.6 ? r(l) : []; } else if (k === 'mere') { const l = cib.filter((j) => !this.loup(j)); c = r(l); } else if (k === 'chien' || k === 'infect') o = Math.random() < 0.6 ? 1 : 0; else if (k === 'fille') o = Math.random() < 0.6 ? 1 : 0;
      else if (k === 'sorciere') { if (q.opt) o = q.x === i || q.x === this.amoureux(i) || Math.random() < 0.55 ? 1 : 0; if (q.max && this.nuit > 1 && !o && Math.random() < 0.3) { const x = this.suspect(i, cib); c = x >= 0 ? [x] : []; } } else if (k === 'corbeau' || k === 'chasseur' || k === 'tranche') { const x = this.suspect(i, cib); c = x >= 0 ? [x] : cib.slice(0, 1); }
      else if (k === 'maire') { const l = this.loup(i) ? cib.filter((j) => this.loup(j)) : cib; c = r(l.length ? l : cib); } else if (k === 'blanc') c = this.vivants().length < 7 || Math.random() < 0.5 ? r(cib) : []; else if (k !== 'bouc') c = r(cib);
      if (!this.repond(i, k, c, o)) { c = cib.slice(0, q.min); if (!this.repond(i, k, c, q.opt ? q.opt[0] : undefined)) this.q[i].shift(); }
    }
    step(dt) {
      this.tm -= dt; const V = this.vivants();
      if (this.ph === 'cartes') { if (this.tm <= 0 || V.every((i) => this.bot(i))) this.coucher(); return; }
      if (this.ph === 'nuit') {
        this.pasMin -= dt; for (const i of V) { if (this.ph !== 'nuit') return; if (this.q[i].length && this.bot(i) && (this.bq[i] -= dt) <= 0) { const k = this.q[i][0].k; if (k === 'loups') { const h = V.some((j) => this.loup(j) && !this.bot(j) && this.lv[j] === undefined); if (this.lv[i] === undefined || !h) { if (!(h && this.tm > 8)) this.auto(i, true); this.bq[i] = 2.5; } else this.bq[i] = 2; if (this.q[i].length > 1) { this.q[i].push(this.q[i].shift()); } } else { this.auto(i, true); this.bq[i] = U.rnd(1.5, 3); } } }
        if (this.tm <= 0) { this.pasMin = 0; return this.finEtape(true); } return this.finEtape(false);
      }
      if (this.ph === 'aube') { if (this.tm <= 0) { this.sentence = 0; this.elu = 0; this.repli(); } return; }
      if (this.ph === 'choix' && this.cond) { const i = this.agit, b = i >= 0 && this.bot(i); if (i < 0) { if (this.tm <= 0) this.executer(this.cond.j, this.cond.apres); } else if (b ? (this.bq[i] -= dt) <= 0 : this.tm <= 0) this.auto(i, b); return; }
      if (this.ph === 'choix') { const i = this.agit; if (!this.q[i].length) return this.repli(); const b = this.bot(i); if (b ? (this.bq[i] -= dt) <= 0 : this.tm <= 0) this.auto(i, b); return; }
      if (this.ph === 'debat') { for (const i of V) if (this.bot(i) && (this.bq[i] -= dt) <= 0) { this.bq[i] = U.rnd(12, 30); const x = Math.random() < 0.8 ? this.suspect(i, V) : -1; if (x !== i) this.acc[i] = x; } if (this.tm <= 0) this.voter(null); return; }
      const E = this.electeurs(); for (const i of E) if (this.v[i] === undefined && this.bot(i) && (this.bq[i] -= dt) <= 0) this.v[i] = this.ph === 'election' ? U.pick(this.loup(i) ? V : V.filter((j) => !/loup/.test(this.sait[i][j] || ''))) : this.suspect(i, this.cib && this.cib.some((j) => j !== i) ? this.cib : V);
      if (E.every((i) => this.v[i] !== undefined)) { this.pasMin -= dt; if (this.pasMin <= 0) this.tm = 0; } if (this.tm <= 0) this.finVote();
    }
    /* ---------- Fin ---------- */
    gagner(t, l) { this.P.forEach((_, i) => { if (l.includes(i)) this.sc[i] += this.vie[i] ? 11 : 10; }); this.finish(t); }
    gagne() {
      if (this.over) return true; const V = this.vivants(), tous = this.P.map((_, i) => i), nom = (l) => l.map((i) => this.n(i)).join(' et '), F = (t, l) => { this.gagner(t, l); return true; }; if (!V.length) return F('Il ne reste personne : le village est désert', []);
      const M = this.maudits(), cup = this.cfg.cupGagne ? tous.filter((i) => this.debut[i] === 'cupidon' && !this.couple.includes(i)) : []; if (M && this.couple.every((i) => this.vie[i]) && V.every((i) => this.couple.includes(i) || cup.includes(i))) return F(`L’amour triomphe : ${nom(this.couple)} gagnent${cup.length ? ' avec Cupidon' : ''} !`, this.couple.concat(cup));
      const f = this.a('flute').filter((i) => !this.loupE[i])[0]; if (f !== undefined && V.length > 1 && V.every((i) => i === f || this.charme[i])) return F(`Tout le village danse : ${this.n(f)}, ${this.nc('flute')}, gagne !`, [f]); if (V.length === 1 && ['blanc', 'flute'].includes(this.camp(V[0]))) return F(`${this.n(V[0])}, ${this.nc(this.role[V[0]])}, est le dernier survivant et gagne !`, [V[0]]);
      const L = V.filter((i) => this.camp(i) === 'loups').length, B = V.some((i) => this.camp(i) === 'blanc'), autres = V.length - L, lie = M ? this.couple : [];
      if (!L && !B) return F('Plus aucun loup : le village gagne !', tous.filter((i) => ['village', 'ange'].includes(this.camp(i)) && !lie.includes(i)));
      if (L && !B && (!autres || (this.cfg.parite && L >= autres && !(M && this.couple.every((i) => this.vie[i]))))) return F('Les loups-garous ont dévoré le village !', tous.filter((i) => this.camp(i) === 'loups' && !lie.includes(i)));
      if (this.nuit >= 40) return F('Le village s’épuise : égalité', []); return false;
    }
    drop(i) {
      if (this.over) return; this.q[i] = []; delete this.v[i]; const a = this.annonce, ph = this.ph; if (this.vie[i]) { this.rumeur = this.rumeur || []; this.mourir(i, 'parti'); if (ph !== 'aube') this.annonce = a; } if (this.maire < 0 && this.nuit > 1 && this.cfg.maire && !this.file.some((f) => f.k === 'maire') && this.vivants().length) this.maire = U.pick(this.vivants());
      this.file = this.file.filter((f) => f.i !== i); if (ph === 'nuit') { for (const j of this.vivants()) for (const q of this.q[j]) if (q.cib) { q.cib = q.cib.filter((x) => this.vie[x]); q.min = Math.min(q.min, q.cib.length); } for (const j in this.lv) if (!this.vie[this.lv[j]]) delete this.lv[j]; } if (ph === 'choix' && this.cond) { if (i === this.cond.j || i === this.agit) this.executer(this.cond.j, this.cond.apres); } else if (ph === 'choix' && this.agit === i) this.repli(); else this.gagne();
    }
    /* ---------- Ce que voit chacun ---------- */
    vu(i, j, tout) { if (tout || i === j || (i >= 0 && this.vie[j] && this.amoureux(i) === j)) return this.role[j]; /* les amoureux se montrent leur carte */ if (!this.vie[j]) return this.cfg.reveler || this.montre[j] === 'idiot' && this.votePlus[j] ? this.montre[j].replace('+', '') : ''; if (this.votePlus[j]) return 'idiot'; if (this.choc[j] && this.role[j] === 'cire') return 'cire'; if (this.debut[j] === 'vv' && this.role[j] === 'vv') return 'vv'; if (i < 0) return ''; if (this.loup(i) && this.loup(j)) return 'loup'; return (this.sait[i][j] || '').replace('+loup', 'loup').replace('+sage', ''); }
    view(i) {
      const moi = i >= 0, attend = this.file.some((f) => f.i === i) || (this.ph === 'choix' && this.agit === i), tout = !!this.over || (moi && !this.vie[i] && !attend && !!this.cfg.morts), L = moi && this.loup(i) && this.vie[i], q = moi && this.q[i].length ? this.q[i][0] : null, vote = this.ph === 'vote' || this.ph === 'election';
      return {
        ph: this.ph, nu: this.nuit, j: this.jour ? 1 : 0, tm: Math.max(0, Math.ceil(this.tm)), t: this.ph === 'aube' ? this.titre : this.ph === 'vote' ? this.motif : '', se: this.sentence ? 1 : this.elu ? 2 : 0, ks: this.ph === 'nuit' ? (this.cfg.nuits === 'ordre' ? this.ks : []) : [], ag: this.ph === 'choix' ? this.cond ? [-1, 'apprentie', this.cond.j] : [this.agit, (this.q[this.agit][0] || {}).k || ''] : null,
        p: this.P.map((_, j) => ({ v: this.vie[j] ? 1 : 0, r: this.vu(i, j, tout), l: (tout && this.loup(j)) || (L && this.loup(j)) || (moi && (i === j || this.amoureux(i) === j) && this.loup(j)) || (!this.vie[j] && this.cfg.reveler && this.montre[j].endsWith('+')) || (moi && this.sait[i][j] === '+loup') ? 1 : 0, s: moi && this.sait[i][j] === '+sage' ? 1 : 0, a: this.couple.includes(j) && (tout || (moi && (this.couple.includes(i) || this.debut[i] === 'cupidon'))) ? 1 : 0, c: this.charme[j] && (tout || (moi && (this.charme[i] || this.role[i] === 'flute'))) ? 1 : 0, x: this.votePlus[j] || this.muets.has(j) ? 1 : 0, h: this.choc[j] && this.role[j] === 'cire' ? 1 : 0 })),
        m: this.maire, me: moi ? { r: this.role[i], l: this.loup(i) ? 1 : 0, v: this.vie[i] ? 1 : 0, n: this.notes[i].slice(-9), pv: this.sansPouvoir && VILLAGE(this.role[i]) ? 0 : 1, po: this.role[i] === 'sorciere' ? [this.pot.vie, this.pot.mort] : null, ju: this.a('juge').includes(i) && !this.jugeUse ? 1 : 0, mq: this.masque[i], vt: this.electeurs().includes(i) ? 1 : 0 } : null, q: q ? { k: q.k, min: q.min || 0, max: q.max || 0, cib: q.cib || [], opt: q.opt || null, x: q.x === undefined ? null : q.x } : null,
        lv: (L || tout) && this.ph === 'nuit' ? this.lv : {}, ms: this.messages(i), cn: this.canal(i), acc: this.ph === 'debat' ? this.acc : [], v: this.ph === 'aube' && (this.sentence || this.elu) ? this.vus : vote ? (this.cfg.secret ? Object.keys(this.v).map(Number) : this.v) : [], mv: vote && moi ? this.v[i] ?? null : null, ci: this.ph === 'vote' ? this.cib : null, an: this.ph === 'aube' ? this.annonce.map(([j, c]) => [j, c, this.cfg.reveler || tout || c === 'bouc' ? this.montre[j] : '']) : [], ru: this.ph === 'aube' ? this.rumeur : [], tr: this.troupe, sc: this.ph === 'cartes' ? this.scen : '', pr: this.pret && moi && this.pret[i] ? 1 : 0, ca: this.cartes,
      };
    }
  }
  LG.G = G; LG.CAUSE = CAUSE;
})();
