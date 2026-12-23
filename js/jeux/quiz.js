/* Question Express : culture générale à la vitesse. Habillage : plateau télé des années 70, ampoules et velours orange. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U;
  // question | bonne réponse | trois mauvaises
  const Q = `Quelle est la capitale de l’Australie ?|Canberra|Sydney|Melbourne|Perth
Combien de côtés a un hexagone ?|6|5|7|8
Quelle planète est la plus grande du système solaire ?|Jupiter|Saturne|Neptune|la Terre
Qui a peint La Joconde ?|Léonard de Vinci|Michel-Ange|Raphaël|Botticelli
Quel est le symbole chimique de l’or ?|Au|Ag|Or|Fe
En quelle année a débuté la Révolution française ?|1789|1799|1776|1815
Quel animal est le plus grand du monde ?|la baleine bleue|l’éléphant d’Afrique|le requin-baleine|la girafe
Combien de cœurs a une pieuvre ?|3|1|2|8
Quelle est la capitale du Canada ?|Ottawa|Toronto|Montréal|Vancouver
Qui a écrit Les Misérables ?|Victor Hugo|Émile Zola|Gustave Flaubert|Honoré de Balzac
Quel pays a la forme d’une botte ?|l’Italie|la Grèce|le Portugal|la Norvège
Combien y a-t-il de touches sur un piano standard ?|88|76|92|100
Quel gaz les plantes absorbent-elles pour la photosynthèse ?|le dioxyde de carbone|l’oxygène|l’azote|l’hélium
Quel est l’océan le plus vaste ?|le Pacifique|l’Atlantique|l’Indien|l’Arctique
Dans quel pays se trouve le Machu Picchu ?|le Pérou|le Chili|la Bolivie|le Mexique
Combien de joueurs une équipe de foot aligne-t-elle ?|11|10|9|12
Quelle est la monnaie du Japon ?|le yen|le won|le yuan|le baht
Quel organe pompe le sang ?|le cœur|le foie|le poumon|le rein
Quel est l’animal terrestre le plus rapide ?|le guépard|le lion|l’antilope|le lévrier
En quelle année l’homme a-t-il marché sur la Lune ?|1969|1959|1972|1965
Quel est le plus long fleuve de France ?|la Loire|la Seine|le Rhône|la Garonne
Qui a composé La Flûte enchantée ?|Mozart|Beethoven|Bach|Chopin
Combien de zéros y a-t-il dans un milliard ?|9|6|12|8
De quelle couleur est l’émeraude ?|verte|rouge|bleue|violette
Quelle ville a accueilli les Jeux olympiques d’été 2024 ?|Paris|Tokyo|Los Angeles|Londres
Quel instrument mesure la température ?|le thermomètre|le baromètre|l’anémomètre|l’hygromètre
Combien de dents a normalement un adulte ?|32|28|30|36
Quel est le métal liquide à température ambiante ?|le mercure|le plomb|l’étain|le zinc
Quelle est la capitale du Brésil ?|Brasilia|Rio de Janeiro|São Paulo|Salvador
Quel écrivain a créé Sherlock Holmes ?|Arthur Conan Doyle|Agatha Christie|Edgar Allan Poe|Jules Verne
Quel pays a offert la statue de la Liberté aux États-Unis ?|la France|le Royaume-Uni|l’Italie|l’Espagne
Combien font 7 × 8 ?|56|54|64|49
Quel est le plus petit pays du monde ?|le Vatican|Monaco|Saint-Marin|Malte
Comment appelle-t-on le petit du sanglier ?|le marcassin|le faon|le levraut|le chevreau
Dans quelle ville se trouve le Colisée ?|Rome|Athènes|Naples|Milan
Quel est le sommet le plus haut d’Europe occidentale ?|le mont Blanc|le Cervin|l’Aneto|l’Etna
Combien de cordes a un violon ?|4|5|6|3
Quelle langue parle-t-on au Brésil ?|le portugais|l’espagnol|le brésilien|le français
Quel oiseau ne vole pas ?|le manchot|le martinet|l’albatros|la cigogne
Quel empereur a été couronné en 1804 ?|Napoléon Ier|Napoléon III|Charlemagne|Louis XVIII
Quelle planète est surnommée la planète rouge ?|Mars|Vénus|Mercure|Jupiter
Combien de minutes dure une journée ?|1 440|1 240|1 640|2 400
Quel fruit est l’ingrédient principal du guacamole ?|l’avocat|le citron vert|la mangue|la tomate
Quelle mer borde Marseille ?|la Méditerranée|la mer du Nord|la Manche|l’Adriatique
Quel est l’os le plus long du corps humain ?|le fémur|le tibia|l’humérus|le radius
Quel peintre s’est coupé une partie de l’oreille ?|Vincent van Gogh|Claude Monet|Pablo Picasso|Paul Cézanne
Quelle est la capitale de la Turquie ?|Ankara|Istanbul|Izmir|Antalya
Combien de pattes a une araignée ?|8|6|10|12
À quelle température l’eau bout-elle au niveau de la mer ?|100 °C|90 °C|110 °C|120 °C
Quel scientifique a formulé la relativité générale ?|Albert Einstein|Isaac Newton|Galilée|Niels Bohr
Quel est le plus grand désert chaud du monde ?|le Sahara|le Gobi|le Kalahari|l’Atacama
Quelle pièce d’échecs se déplace en L ?|le cavalier|le fou|la tour|la dame
Quel mur célèbre est tombé en 1989 ?|le mur de Berlin|le mur d’Hadrien|la Grande Muraille|le mur de l’Atlantique
Combien de couleurs compte-t-on d’habitude dans l’arc-en-ciel ?|7|5|6|8
Quelle est la capitale de la Suisse ?|Berne|Zurich|Genève|Lausanne
Quel animal produit la soie ?|le bombyx|la coccinelle|l’abeille|la cigale
Dans quel sport marque-t-on des essais ?|le rugby|le handball|le hockey|le volley
Quel est l’élément chimique de symbole K ?|le potassium|le krypton|le calcium|le phosphore
Quelle femme a reçu deux prix Nobel ?|Marie Curie|Rosalind Franklin|Ada Lovelace|Simone Veil
Combien d’États comptent les États-Unis ?|50|48|52|51
Quel fromage est traditionnel dans la tartiflette ?|le reblochon|le comté|le roquefort|le brie
Quelle ville est surnommée la Ville rose ?|Toulouse|Bordeaux|Montpellier|Nice
Quel est le premier nombre premier ?|2|1|3|0
Quel os protège le cerveau ?|le crâne|le sternum|la rotule|le bassin
Quelle est la plus grande île du monde ?|le Groenland|Madagascar|la Nouvelle-Guinée|Bornéo
Dans quelle ville est née la pizza margherita ?|Naples|Rome|Florence|Venise
Quel est le jour le plus long de l’année dans l’hémisphère Nord ?|vers le 21 juin|vers le 21 mars|vers le 1er août|vers le 21 décembre
Quelle étoile est la plus proche de la Terre ?|le Soleil|Proxima du Centaure|Sirius|l’étoile polaire
Combien de cases a un échiquier ?|64|81|100|49
Quel roi était surnommé le Roi-Soleil ?|Louis XIV|Louis XVI|Henri IV|François Ier
Quel est l’ingrédient de base du houmous ?|le pois chiche|la lentille|la fève|le haricot rouge
Quel pays a remporté la Coupe du monde de football 2018 ?|la France|la Croatie|l’Allemagne|le Brésil
Quelle est la capitale du Maroc ?|Rabat|Casablanca|Marrakech|Fès
Comment s’appelle la peur des araignées ?|l’arachnophobie|la claustrophobie|l’agoraphobie|l’acrophobie
Quel arbre donne les glands ?|le chêne|le hêtre|le châtaignier|le platane
Combien de bits y a-t-il dans un octet ?|8|4|16|10`.split('\n').map((l) => l.split('|'));
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.dk = U.shuffle(Q.map((_, i) => i)); this.r = 0; this.st = P.map(() => 0); this.next(); }
    next() { if (this.r >= this.cfg.rounds) return this.finish(); const q = Q[this.dk[this.r % this.dk.length]]; this.r++; this.q = q[0]; this.o = U.shuffle(q.slice(1)); this.ok = this.o.indexOf(q[1]); this.an = this.P.map(() => -1); this.pt = this.P.map(() => 0); this.ph = 'q'; this.tm = this.cfg.time; this.bt = this.P.map((_, i) => U.rnd(0.18, 0.75) * this.cfg.time * [1.2, 1, 0.65][this.lvl(i)]); this.info = `Question ${this.r}/${this.cfg.rounds}`; }
    ans(i, k) { if (this.ph !== 'q' || this.an[i] >= 0 || !(k >= 0 && k < 4)) return; this.an[i] = k; if (k === this.ok) { this.st[i]++; this.pt[i] = 50 + Math.round(50 * this.tm / this.cfg.time) + (this.st[i] >= 3 ? 20 : 0); } else this.st[i] = 0; this.ev('tick'); }
    input(i, a) { if (a.t === 'r') this.ans(i, a.k | 0); }
    step(dt) { this.tm -= dt; if (this.ph === 'q') { const el = this.cfg.time - this.tm; for (const i of this.active()) if (this.bot(i) && this.an[i] < 0 && el > this.bt[i]) this.ans(i, Math.random() < [0.4, 0.62, 0.86][this.cfg.bot] ? this.ok : U.pick([0, 1, 2, 3].filter((k) => k !== this.ok))); if (this.tm <= 0 || this.active().every((i) => this.an[i] >= 0)) { this.ph = 'r'; this.tm = 4; this.P.forEach((_, i) => { if (this.an[i] < 0) this.st[i] = 0; this.sc[i] += this.pt[i]; }); this.ev('pick'); } } else if (this.tm <= 0) this.next(); }
    view(i) { const r = this.ph === 'r'; return { ph: this.ph, q: this.q, o: this.o, ok: r ? this.ok : -1, me: i >= 0 ? this.an[i] : -1, d: this.an.map((a) => (r ? a : a >= 0 ? 9 : -1)), pt: r ? this.pt : [], tm: Math.max(0, Math.round(this.tm * 10) / 10) }; }
  }
  GM.engine('quiz', {
    create: (c, P) => new G(c, P), dom: true, nocount: true, hud: 'right', perPlayer: true, hz: 6,
    keys: '[1] à [4] ou clic : répondre. Plus tu es rapide, plus tu marques ; trois bonnes réponses de suite rapportent un bonus',
    theme: { bg: '#7a2e12', fg: '#fff1d0', ac: '#ffc145', panel: 'rgba(74,24,8,.92)', font: "'Righteous',sans-serif", gfont: 'Righteous', rad: '26px' },
    client(C) {
      let sig = '', v = null; const go = (k) => { if (v && v.ph === 'q' && v.me < 0 && C.me >= 0) C.send({ t: 'r', k }); };
      return {
        key(k) { const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(k); if (n >= 0) go(n); },
        draw(c, w, h, g) {
          v = g; const b = C.ui.querySelector('.qz-t i'); if (b) b.style.width = `${g.ph === 'q' ? g.tm / C.cfg.time * 100 : 0}%`; const k = JSON.stringify([g.q, g.ph, g.me, g.d]); if (k === sig) return; sig = k;
          C.ui.innerHTML = `<div class="qz"><div class="qz-q">${U.esc(g.q)}</div><div class="qz-t"><i style="width:${g.ph === 'q' ? g.tm / C.cfg.time * 100 : 0}%"></i></div><div class="qz-r">${g.o.map((o, i) => `<button type="button" data-k="${i}" class="${g.ok === i ? 'bon' : g.ok >= 0 && g.me === i ? 'faux' : g.me === i ? 'moi' : ''}" ${g.ph === 'q' && g.me < 0 && C.me >= 0 ? '' : 'disabled'}><b>${i + 1}</b><span>${U.esc(o)}</span><em>${g.ph === 'r' ? g.d.map((a, j) => (a === i ? `<i style="background:${C.P[j].color}" title="${U.esc(C.name(j))}"></i>` : '')).join('') : ''}</em></button>`).join('')}</div><p class="cons">${g.ph === 'r' ? (C.me < 0 ? 'Bonne réponse affichée' : g.pt[C.me] ? `Bien vu ! +${g.pt[C.me]}` : g.me < 0 ? 'Temps écoulé…' : 'Raté !') : `${g.d.filter((x) => x >= 0).length}/${C.P.length} réponses`}</p></div>`;
          C.ui.querySelectorAll('[data-k]').forEach((q) => (q.onclick = () => go(+q.dataset.k)));
        },
      };
    },
  });
})();
