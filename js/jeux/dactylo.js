/* Dactylo Turbo : recopier le texte plus vite que les autres. Habillage : machine à écrire, papier et ruban bicolore. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U;
  const TX = ['Le chat du voisin a encore volé une saucisse, puis il est reparti en sifflant comme si de rien n’était.', 'Ce matin, le boulanger a inventé un croissant si long qu’il a fallu deux clients pour le porter.', 'Un pingouin en costume attend le bus depuis une heure, mais le bus a peur des pingouins.', 'La recette est simple : trois œufs, un peu de farine, beaucoup de patience et une bonne excuse.', 'Au bout du jardin, une taupe a creusé un tunnel qui débouche directement dans la cuisine.', 'Mon ordinateur m’a demandé si j’étais un robot, et je n’ai pas su quoi lui répondre.', 'Les nuages passent lentement au-dessus du port pendant que les mouettes préparent leur prochain coup.', 'Il faut vraiment être très distrait pour chercher ses lunettes quand on les a sur le nez.', 'La vieille horloge du salon retarde de dix minutes, sauf le lundi où elle refuse de sonner.', 'Dans le train de nuit, tout le monde dormait sauf le contrôleur, qui jouait de l’harmonica.', 'Le dragon n’aimait pas les chevaliers : trop de métal, pas assez de goût, et un bruit affreux.', 'Pour traverser la rivière, il suffit de sauter de pierre en pierre sans jamais regarder ses pieds.', 'Ma grand-mère joue aux échecs avec le facteur, et cela fait six ans que mon courrier est en retard.', 'Les extraterrestres ont visité la Terre un mardi, mais tout était fermé pour cause de jour férié.', 'Une girafe enrhumée, c’est au moins quatre mètres d’écharpe et une très longue nuit de sommeil.', 'Le vent a tourné la page avant moi, alors je ne saurai jamais qui a mangé le dernier biscuit.'];
  const nc = (s) => s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘`]/g, "'");
  /** Nombre de lettres justes depuis le début (accents, majuscules et forme de l'apostrophe tolérés). */
  function good(txt, s) { let i = 0, j = 0; while (i < txt.length && j < s.length) { const a = nc(txt[i]); if (nc(s.slice(j, j + a.length)) === a && a.length > 1) { i++; j += a.length; } else if (nc(s[j]) === a) { i++; j++; } else break; } return [i, j]; }
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.dk = U.shuffle(TX.slice()); this.r = 0; this.tt = 0; this.next(); }
    next() { if (this.r >= this.cfg.rounds) return this.finish(); this.tx = this.dk[this.r % this.dk.length]; this.r++; this.n = this.P.map(() => 0); this.pl = this.P.map(() => 0); this.vi = this.P.map(() => 0); this.f = 0; this.ph = 'pret'; this.tm = 3; this.bs = this.P.map((_, i) => U.rnd(0.85, 1.15) * [2.4, 4.1, 6.6][this.lvl(i)]); this.info = `Manche ${this.r}/${this.cfg.rounds}`; }
    set(i, n) { if (this.pl[i]) return; this.n[i] = n; this.vi[i] = Math.round(n / 5 / Math.max(0.5, this.el) * 60); if (n >= this.tx.length) { this.pl[i] = ++this.f; this.sc[i] += Math.max(1, this.P.length - this.f + 1) + (this.f === 1 ? 1 : 0); this.ev('pick'); this.say(`${this.P[i].name} termine ${this.f === 1 ? 'premier' : this.f + 'e'} (${this.vi[i]} mots/min)`); } }
    input(i, a) { if (a.t !== 's' || this.ph !== 'jeu' || typeof a.s !== 'string') return; const n = good(this.tx, a.s.slice(0, 300))[0]; if (n / Math.max(0.6, this.el) > 25) return; this.set(i, Math.max(this.n[i], n)); }
    step(dt) { this.tm -= dt; if (this.ph === 'pret') { if (this.tm <= 0) { this.ph = 'jeu'; this.tm = 90; this.el = 0; this.ev('jump'); } return; } if (this.ph === 'fin') { if (this.tm <= 0) this.next(); return; } this.el += dt; this.fr = (this.fr || 0) + dt; if (this.fr > 0.12) { for (const i of this.active()) if (this.bot(i) && !this.pl[i]) this.set(i, Math.min(this.tx.length, Math.max(this.n[i], Math.floor(this.el * this.bs[i] + Math.sin(this.el * 2 + i) * 1.5)))); this.fr = 0; } const l = this.active(); if (this.f && this.tm > 25) this.tm = 25; if (this.tm <= 0 || l.every((i) => this.pl[i])) { this.ph = 'fin'; this.tm = 3.5; this.ev('win'); } }
    view() { return { ph: this.ph, x: this.ph === 'pret' ? '' : this.tx, r: this.r, n: this.n, p: this.pl, v: this.vi, l: this.tx.length, tm: Math.max(0, Math.ceil(this.tm)) }; }
  }
  GM.engine('dactylo', {
    create: (c, P) => new G(c, P), dom: true, nocount: true, hud: 'top', hz: 8,
    keysT: 'Touche la case et recopie le texte. Accents et majuscules ne sont pas obligatoires, mais une faute bloque : corrige-la',
    keys: 'Recopie le texte au clavier. Accents et majuscules ne sont pas obligatoires, mais une faute bloque : corrige-la',
    theme: { bg: '#cfd8d2', fg: '#22302b', ac: '#b3261e', panel: '#f6f3e8', font: "'Cutive Mono',monospace", gfont: 'Cutive+Mono', rad: '2px' },
    client(C) {
      let r = -1, ph = ''; C.ui.innerHTML = '<div class="dt"><div class="dt-p"><p></p></div><input autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Recopie le texte ici" placeholder="Prépare tes doigts…"><div class="dt-c"></div></div>'; const Q = (s) => C.ui.querySelector(s), I = Q('input');
      I.onpaste = I.ondrop = (e) => e.preventDefault(); let tx = ''; const show = () => { const [i, j] = good(tx, I.value), bad = I.value.length - j; Q('p').innerHTML = `<b>${U.esc(tx.slice(0, i))}</b><mark>${U.esc(tx.slice(i, i + Math.max(1, bad)))}</mark>${U.esc(tx.slice(i + Math.max(1, bad)))}`; I.classList.toggle('faux', bad > 0); return i; };
      I.oninput = () => { show(); C.send({ t: 's', s: I.value }); };
      return { draw(c, w, h, g) {
        if (g.r !== r || g.ph !== ph) { const start = g.ph === 'jeu' && ph !== 'jeu'; r = g.r; ph = g.ph; tx = g.x; if (ph === 'pret') { I.value = ''; Q('p').textContent = ''; I.disabled = true; } else show(); I.disabled = ph !== 'jeu' || C.me < 0; if (start && C.me >= 0) I.focus(); }
        if (g.ph === 'pret') Q('p').textContent = `Prêts ? ${g.tm}`; if (C.me >= 0 && g.p[C.me] && !I.disabled) { I.disabled = true; I.blur(); }
        const s = g.n.map((n, i) => `<div class="dt-l" style="--c:${C.P[i].color}"><span>${U.esc(C.name(i))}</span><div><i style="left:${n / g.l * 100}%"></i></div><em>${g.p[i] ? `${g.p[i]}${g.p[i] === 1 ? 'er' : 'e'} · ` : ''}${g.v[i]} mots/min</em></div>`).join(''), b = Q('.dt-c'); if (b._s !== s) { b._s = s; if (b.children.length !== g.n.length) b.innerHTML = s; else g.n.forEach((n, i) => { const e = b.children[i]; e.querySelector('i').style.left = `${n / g.l * 100}%`; e.querySelector('em').textContent = `${g.p[i] ? `${g.p[i]}${g.p[i] === 1 ? 'er' : 'e'} · ` : ''}${g.v[i]} mots/min`; }); }
      } };
    },
  });
})();
