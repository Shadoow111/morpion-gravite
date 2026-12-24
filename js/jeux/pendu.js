/* Le Pendu : un mot caché, une lettre chacun son tour, un trait de craie par erreur. Habillage : tableau noir. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U;
  // Mots du jeu, par thème (le thème sert d'indice)
  const MOTS = {
    Animaux: 'chat girafe crocodile papillon éléphant hérisson dauphin perroquet écureuil kangourou grenouille rhinocéros pingouin libellule tortue renard chouette araignée hippopotame méduse chameau panthère loutre castor blaireau autruche flamant coccinelle scorpion baleine zèbre lynx',
    'À table': 'fromage croissant ratatouille chocolat spaghetti artichaut framboise omelette moutarde aubergine confiture crêpe saucisson pamplemousse baguette mayonnaise raclette tartiflette pistache courgette yaourt gaufre concombre myrtille quiche vinaigrette biscuit noisette radis poireau brioche kiwi',
    'À la maison': 'canapé fourchette aspirateur oreiller casserole escalier parapluie bougie réveil armoire rideau serrure balai bouilloire tabouret étagère lampadaire couverture miroir cheminée paillasson interrupteur baignoire tiroir ciseaux passoire coussin grenier robinet cintre',
    Métiers: 'boulanger pompier astronaute vétérinaire plombier dentiste jardinier journaliste facteur bibliothécaire menuisier pharmacien cuisinier détective électricien coiffeur chirurgien professeur architecte magicien acrobate bijoutier serveur apiculteur fleuriste pilote juge maçon traducteur berger',
    Nature: 'volcan tempête forêt cascade marée avalanche champignon montagne désert glacier tournesol marguerite brouillard rivière falaise coquillage tornade étoile planète clairière bourgeon cactus éclipse orage prairie rosée écorce lagune jungle nuage',
    'Pays et villes': 'portugal islande marseille australie belgique bordeaux argentine norvège toulouse mexique amsterdam égypte strasbourg canada venise madagascar finlande tokyo grenoble maroc singapour irlande barcelone pologne vietnam lisbonne sénégal bruxelles chypre dunkerque',
    'Sports et jeux': 'escalade natation trampoline badminton marathon gymnastique pétanque rugby escrime parachute patinage équitation basketball haltères raquette plongeoir skateboard karaté cyclisme échiquier toboggan puzzle dominos marelle arbitre médaille ballon trottinette voile judo',
    Transports: 'hélicoptère bicyclette montgolfière tracteur ambulance paquebot camion locomotive pirogue fusée tramway voilier autobus scooter carrosse planeur caravane téléphérique traîneau dirigeable métro radeau remorque péniche moto',
    'Musique et arts': 'guitare trompette accordéon violon batterie orchestre peinture sculpture harmonica clarinette théâtre piano saxophone chorale aquarelle tambourin refrain cinéma marionnette contrebasse xylophone mosaïque danseuse harpe concert flûte poésie rythme',
    Contes: 'sorcière dragon licorne chevalier fantôme princesse vampire sirène château potion lutin pirate trésor squelette couronne grimoire ogre citrouille labyrinthe minotaure gargouille elfe dragonneau armure donjon enchanteur loup nain géant malédiction',
    'Corps et habits': 'moustache genou chaussette cravate épaule écharpe estomac sandale visage casquette sourcil pantalon oreille bretelles cheville imperméable coude chapeau pyjama colonne paupière ceinture poignet mitaine nombril salopette langue botte cerveau gilet',
    'École et bureau': 'calculatrice dictionnaire cartable gomme trousse imprimante agrafeuse récréation ordinateur géométrie cahier équerre tableau alphabet bibliothèque enveloppe souris grammaire compas crayon stylo clavier multiplication histoire punaise surligneur classeur dossier brouillon question',
  };
  const THEMES = Object.keys(MOTS), FREQ = 'esaitnrulodcmpgvbfhqyxjkwz', LETTRES = 'abcdefghijklmnopqrstuvwxyz';
  /** Une lettre sans accent ni majuscule : « é » se trouve avec E. */
  const nu = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), propre = (s) => s.replace(/œ/g, 'oe').replace(/Œ/g, 'Oe').replace(/æ/g, 'ae').replace(/Æ/g, 'Ae').normalize('NFC'), cache = (x) => /[a-z]/.test(nu(x));
  const TOUS = THEMES.flatMap((t) => MOTS[t].split(' ').map((m) => [m, t])), TAILLE = { courts: [1, 6], moyens: [7, 9], longs: [10, 99], tous: [1, 99] };

  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.dk = this.paquet(); this.r = 0; this.trouves = 0; this.debut = U.int(0, P.length - 1); this.next(); }
    /** Mots en jeu : ceux de l'hôte s'il en a écrit (seuls ou mêlés), sinon ceux du thème et de la longueur choisis. */
    paquet() {
      const c = this.cfg, miens = U.liste(c.mots, /[\n,;]+/, 300, 28).map((m) => [propre(m), 'Mot de l’hôte']).filter((m) => cache(m[0])), [a, b] = TAILLE[c.taille] || TAILLE.tous;
      if (miens.length && c.melange !== 'mix') return U.shuffle(miens);
      // trop peu de mots de cette longueur dans le thème : on complète avec les plus proches, pour ne pas se répéter
      const ecart = ([m]) => Math.max(0, a - m.length, m.length - b), l = U.shuffle(TOUS.filter((e) => c.theme === 'tous' || THEMES[c.theme] === e[1])).sort((x, y) => ecart(x) - ecart(y));
      return U.shuffle([...miens, ...l.slice(0, Math.max(l.filter((e) => !ecart(e)).length, c.rounds, 10))]);
    }
    next() {
      if (this.r >= this.cfg.rounds) return this.finish();
      if (!this.dk.length) this.dk = this.paquet(); [this.mot, this.th] = this.dk.pop(); this.r++; this.lt = [...this.mot].map((x) => (cache(x) ? nu(x) : '')); this.u = []; this.er = 0; this.ph = 'jeu'; this.qui = -1;
      this.debut = this.nextTurn(this.debut); this.info = `Mot ${this.r}/${this.cfg.rounds}`; this.tour(this.debut);
    }
    tour(i) { this.turn = i; this.tm = this.cfg.turnTime; this.bt = U.rnd(1.2, 2.6); }
    essayees() { return this.u.map((e) => e[0]).join(''); }
    jouer(i, l) {
      const n = this.lt.filter((x) => x === l).length; this.u.push([l, n, i]);
      if (!n) { this.rate(i); return; }
      this.sc[i] += n; if (this.lt.every((x) => !x || this.essayees().includes(x))) { this.sc[i] += 3; this.qui = i; this.trouves++; this.fin(); return; }
      this.ev('pick'); this.tour(this.cfg.rejouer ? i : this.nextTurn(i));
    }
    rate(i) { this.er++; if (this.er >= this.cfg.erreurs) { this.fin(); return; } this.ev('bad'); this.tour(this.nextTurn(i)); }
    fin() { this.ph = 'fin'; this.tm = 5; this.ev(this.qui >= 0 ? 'win' : 'boom'); }
    input(i, a) { if (a.t === 'l' && this.ph === 'jeu' && i === this.turn && typeof a.l === 'string' && a.l.length === 1 && LETTRES.includes(a.l) && !this.essayees().includes(a.l)) this.jouer(i, a.l); }
    /** Lettre d'un robot : la plus utile parmi les mots encore possibles, ou une lettre fréquente s'il est moins fort. */
    choix() {
      const e = this.essayees(), libres = [...FREQ].filter((l) => !e.includes(l)), lv = this.cfg.bot;
      if (Math.random() < [0.1, 0.4, 1][lv]) {
        const ok = TOUS.filter(([m]) => m.length === this.lt.length && [...m].every((x, k) => { const l = nu(x), v = this.lt[k]; return e.includes(v) || e.includes(l) ? l === v : true; }));
        if (ok.length) { const n = libres.map((l) => [l, ok.filter(([m]) => nu(m).includes(l)).length]).sort((a, b) => b[1] - a[1]); if (n[0][1]) return n[0][0]; }
      }
      return libres[Math.min(libres.length - 1, U.int(0, [7, 4, 1][lv]))];
    }
    step(dt) {
      this.tm -= dt; if (this.ph === 'fin') { if (this.tm <= 0) this.next(); return; }
      if (this.bot(this.turn) && (this.bt -= dt) <= 0) { this.jouer(this.turn, this.choix()); return; }
      if (this.tm <= 0) { this.say(`Trop tard, ${this.P[this.turn].name} !`); this.rate(this.turn); }
    }
    live(k) { if (['mots', 'melange', 'theme', 'taille'].includes(k)) this.dk = this.paquet(); if (k === 'erreurs' && this.ph === 'jeu' && this.er >= this.cfg.erreurs) this.fin(); this.info = `Mot ${this.r}/${this.cfg.rounds}`; return true; }
    drop(i) { if (i === this.turn && this.ph === 'jeu') { const n = this.nextTurn(i); if (n >= 0) this.tour(n); } }
    /** Seul : pas de gagnant, on annonce les mots trouvés. */
    finish(t, low) { super.finish(t || (this.P.length === 1 ? `${this.trouves} mot${this.trouves > 1 ? 's' : ''} trouvé${this.trouves > 1 ? 's' : ''} sur ${this.cfg.rounds}` : null), low); }
    view() { const e = this.essayees(), f = this.ph === 'fin'; return { ph: this.ph, r: this.r, m: [...this.mot].map((x, k) => (f || !this.lt[k] || e.includes(this.lt[k]) ? x : '_')), v: f ? this.lt.map((x) => (!x || e.includes(x) ? 1 : 0)) : null, th: this.cfg.indice ? this.th : '', u: this.u, e: this.er, x: this.cfg.erreurs, q: this.qui, tm: Math.max(0, Math.ceil(this.tm)) }; }
  }

  // Les onze traits du dessin, dans l'ordre
  const TRAITS = ['<path d="M22 286q70-6 150 0"/>', '<path d="M62 284q-3-130 0-258"/>', '<path d="M54 27q70-4 146 0"/>', '<path d="M64 78l48-49"/>', '<path d="M188 28q2 18 0 34"/>', '<circle cx="188" cy="84" r="22"/>', '<path d="M188 107q-3 40 0 74"/>', '<path d="M187 124q-16 14-32 34"/>', '<path d="M189 124q16 14 32 34"/>', '<path d="M187 180q-14 24-26 50"/>', '<path d="M189 180q14 24 26 50"/>'];
  const VISAGE = { peur: '<path d="M180 80v3M196 80v3M182 95q6-5 12 0"/>', perdu: '<path d="M177 77l6 6m0-6l-6 6M193 77l6 6m0-6l-6 6M181 96h14"/>' };
  GM.engine('pendu', {
    create: (c, P) => new G(c, P), dom: true, nocount: true, hud: 'left', hz: 6,
    keys: 'À ton tour, tape une lettre au clavier ou clique dessus. Les accents ne comptent pas : E trouve aussi É',
    theme: { bg: '#24392f', fg: '#f4f1e6', ac: '#ffd75e', panel: 'rgba(18,32,26,.88)', font: "'Cabin Sketch',cursive", gfont: 'Cabin+Sketch:wght@400;700', rad: '6px' },
    client(C) {
      const ecran = GM.ecran(C); let er = 0, vu = 0, manche = 0, envoi = '';
      const jeu = () => C.snap && C.snap.g, peut = (l) => { const g = jeu(); return g && !C.snap.ov && g.ph === 'jeu' && C.snap.tu === C.me && C.me >= 0 && !g.u.some((e) => e[0] === l); };
      const tape = (l) => { const g = jeu(); if (!peut(l) || envoi === g.r + l) return; envoi = g.r + l; C.send({ t: 'l', l }); };
      return {
        key(k, e) { if (!e || !e.key || e.ctrlKey || e.metaKey || e.altKey) return false; const l = nu(e.key); if (!/^[a-z]$/.test(l)) return false; tape(l); return true; },
        draw(c, w, h, g) {
          const tm = C.ui.querySelector('.pe-tm'); if (tm) { tm.textContent = `${g.tm} s`; tm.classList.toggle('vite', g.ph === 'jeu' && g.tm <= 5); }
          ecran([g.r, g.ph, g.u, g.e, g.x, g.th, C.snap.tu, !!C.snap.ov], () => {
            if (g.r !== manche) { manche = g.r; er = vu = 0; }
            const moi = C.snap.tu === C.me, fin = g.ph === 'fin', nom = `<b style="--c:${(C.P[C.snap.tu] || {}).color}">${U.esc(C.name(C.snap.tu))}</b>`, n = Math.ceil(g.e / g.x * TRAITS.length), der = g.u.length > vu ? g.u[g.u.length - 1][0] : '', perdu = fin && g.q < 0;
            const dessin = TRAITS.map((t, k) => (k < n ? `<g class="${k >= er ? 'neuf' : ''}">${t.replace('/>', ' pathLength="1"/>')}</g>` : '')).join('') + (n > 5 ? `<g class="fin">${perdu ? VISAGE.perdu : VISAGE.peur}</g>` : ''); er = n; vu = g.u.length;
            let k = -1; const mots = g.m.join('').split(' ').map((m) => { const r = [...m].map((x) => { k++; const plein = x !== '_', rate = g.v && !g.v[k]; return /[a-z_]/.test(nu(x)) ? `<i class="${plein ? 'ok' : ''}${rate ? ' rate' : ''}${plein && !rate && nu(x) === der ? ' neuf' : ''}">${plein ? U.esc(x.toUpperCase()) : ''}</i>` : `<i class="signe">${U.esc(x)}</i>`; }).join(''); k++; return `<span>${r}</span>`; }).join(''), long = Math.max(...g.m.join('').split(' ').map((m) => m.length));
            const msg = fin ? (g.q >= 0 ? `Mot trouvé par <b style="--c:${C.P[g.q].color}">${U.esc(C.name(g.q))}</b> !` : 'Pendu ! Personne n’a trouvé.') : moi ? 'À toi : choisis une lettre' : `Au tour de ${nom}`;
            const clav = [...LETTRES].map((l) => { const e = g.u.find((x) => x[0] === l); return `<button type="button" data-l="${l}" class="${e ? (e[1] ? 'oui' : 'non') : ''}" ${e || !moi || fin ? 'disabled' : ''}>${l.toUpperCase()}</button>`; }).join('');
            return `<div class="pe${moi && !fin ? ' moi' : ''}"><div class="pe-g"><svg viewBox="0 0 240 300" role="img" aria-label="${g.e} erreur${g.e > 1 ? 's' : ''} sur ${g.x}">${dessin}</svg><p>${g.e} erreur${g.e > 1 ? 's' : ''} sur ${g.x}</p></div><div class="pe-d">${g.th ? `<p class="pe-th">Thème : ${U.esc(g.th)}</p>` : ''}<div class="pe-mot" style="--n:${long}">${mots}</div><p class="pe-msg" role="status">${msg} <em class="pe-tm">${g.tm} s</em></p><div class="pe-cl">${clav}</div></div></div>`;
          }, (ui) => ui.querySelectorAll('[data-l]').forEach((b) => (b.onclick = () => tape(b.dataset.l))));
        },
      };
    },
  });
})();
