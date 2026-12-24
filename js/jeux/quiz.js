/* Question Express : des questions de tous les styles, à la vitesse. Habillage : plateau télé des années 70, ampoules et velours orange. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U;
  // [style, question, bonne réponse, trois mauvaises, remarque] : voir quiz-questions.js
  const Q = GM.QUIZ, SERIEUX = 'Culture générale', VUES = new Set(); // VUES : questions déjà posées depuis l'ouverture de la page
  const JUSTE = ['Bien vu !', 'Quel cerveau !', 'Joli !', 'Tu avais révisé, avoue.', 'Champion du monde !', 'La classe.', 'Einstein tremble.', 'Même pas eu peur.'], RATE = ['Raté !', 'Aïe.', 'C’était presque pas ça.', 'Le public est gêné.', 'Bel effort. Non.', 'Ta prof t’a vu.', 'On dira que c’était la souris.', 'Courageux, mais non.'], LENT = ['Temps écoulé…', 'Tu dormais ?', 'La réponse arrive par la poste ?', 'Trop tard, l’escargot !'];
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.dk = this.paquet(); this.r = 0; this.st = P.map(() => 0); this.next(); }
    /** Une question de chaque style, dans le désordre, puis on recommence ; les questions déjà vues passent en dernier. */
    paquet() {
      const st = this.cfg.style, G0 = new Map(); U.shuffle(Q.map((_, i) => i)).filter((i) => (st === 'culture' ? Q[i][0] === SERIEUX : st === 'drole' ? Q[i][0] !== SERIEUX : true)).sort((a, b) => VUES.has(a) - VUES.has(b)).forEach((i) => { const l = G0.get(Q[i][0]); if (l) l.push(i); else G0.set(Q[i][0], [i]); });
      const d = []; while (G0.size) for (const k of U.shuffle([...G0.keys()])) { d.push(G0.get(k).shift()); if (!G0.get(k).length) G0.delete(k); } return d;
    }
    live(k) { if (k === 'style') { this.dk = [...this.dk.slice(0, this.r), ...this.paquet()]; return true; } return false; }
    next() { if (this.r >= this.cfg.rounds) return this.finish(); const n = this.dk[this.r % this.dk.length], q = Q[n]; VUES.add(n); this.r++; this.c = q[0]; this.q = q[1]; this.o = U.shuffle(q.slice(2, 6)); this.ok = this.o.indexOf(q[2]); this.rq = q[6] || ''; this.an = this.P.map(() => -1); this.pt = this.P.map(() => 0); this.ph = 'q'; this.tm = this.cfg.time; this.bt = this.P.map((_, i) => U.rnd(0.18, 0.75) * this.cfg.time * [1.2, 1, 0.65][this.lvl(i)]); this.info = `Question ${this.r}/${this.cfg.rounds}`; }
    ans(i, k) { if (this.ph !== 'q' || this.an[i] >= 0 || !(k >= 0 && k < 4)) return; this.an[i] = k; if (k === this.ok) { this.st[i]++; this.pt[i] = 50 + Math.round(50 * this.tm / this.cfg.time) + (this.st[i] >= 3 ? 20 : 0); } else this.st[i] = 0; this.ev('tick'); }
    input(i, a) { if (a.t === 'r') this.ans(i, a.k | 0); }
    step(dt) { this.tm -= dt; if (this.ph === 'q') { const el = this.cfg.time - this.tm; for (const i of this.active()) if (this.bot(i) && this.an[i] < 0 && el > this.bt[i]) this.ans(i, Math.random() < [0.4, 0.62, 0.86][this.cfg.bot] ? this.ok : U.pick([0, 1, 2, 3].filter((k) => k !== this.ok))); if (this.tm <= 0 || this.active().every((i) => this.an[i] >= 0)) { this.ph = 'r'; this.tm = this.rq ? 6.5 : 4; this.P.forEach((_, i) => { if (this.an[i] < 0) this.st[i] = 0; this.sc[i] += this.pt[i]; }); this.ev('pick'); } } else if (this.tm <= 0) this.next(); }
    view(i) { const r = this.ph === 'r'; return { ph: this.ph, c: this.c, n: r ? this.rq : '', q: this.q, o: this.o, ok: r ? this.ok : -1, me: i >= 0 ? this.an[i] : -1, d: this.an.map((a) => (r ? a : a >= 0 ? 9 : -1)), pt: r ? this.pt : [], tm: Math.max(0, Math.round(this.tm * 10) / 10) }; }
  }
  GM.engine('quiz', {
    create: (c, P) => new G(c, P), dom: true, nocount: true, hud: 'right', perPlayer: true, hz: 6,
    keysT: 'Touche ta réponse. Plus tu es rapide, plus tu marques ; trois bonnes réponses de suite rapportent un bonus',
    keys: '[1] à [4] ou clic : répondre. Plus tu es rapide, plus tu marques ; trois bonnes réponses de suite rapportent un bonus',
    theme: { bg: '#7a2e12', fg: '#fff1d0', ac: '#ffc145', panel: 'rgba(74,24,8,.92)', font: "'Righteous',sans-serif", gfont: 'Righteous', rad: '26px' },
    client(C) {
      let sig = '', v = null; const go = (k) => { if (v && v.ph === 'q' && v.me < 0 && C.me >= 0) C.send({ t: 'r', k }); };
      return {
        key(k) { const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(k); if (n >= 0) go(n); },
        draw(c, w, h, g) {
          v = g; const b = C.ui.querySelector('.qz-t i'); if (b) b.style.width = `${g.ph === 'q' ? g.tm / C.cfg.time * 100 : 0}%`; const k = JSON.stringify([g.q, g.ph, g.me, g.d]); if (k === sig) return; sig = k; const mot = (l) => l[(g.q.length * 7 + g.o[0].length * 3 + C.me) % l.length];
          C.ui.innerHTML = `<div class="qz"><div class="qz-c">${U.esc(g.c)}</div><div class="qz-q">${U.esc(g.q)}</div><div class="qz-t"><i style="width:${g.ph === 'q' ? g.tm / C.cfg.time * 100 : 0}%"></i></div><div class="qz-r">${g.o.map((o, i) => `<button type="button" data-k="${i}" class="${g.ok === i ? 'juste' : g.ok >= 0 && g.me === i ? 'faux' : g.me === i ? 'moi' : ''}" ${g.ph === 'q' && g.me < 0 && C.me >= 0 ? '' : 'disabled'}><b>${i + 1}</b><span>${U.esc(o)}</span><em>${g.ph === 'r' ? g.d.map((a, j) => (a === i ? `<i style="background:${C.P[j].color}" title="${U.esc(C.name(j))}"></i>` : '')).join('') : ''}</em></button>`).join('')}</div><p class="cons">${g.ph === 'r' ? (C.me < 0 ? 'Bonne réponse affichée' : g.pt[C.me] ? `${mot(JUSTE)} +${g.pt[C.me]}` : g.me < 0 ? mot(LENT) : mot(RATE)) : `${g.d.filter((x) => x >= 0).length}/${C.P.length} réponses`}</p>${g.n ? `<p class="qz-n">${U.esc(g.n)}</p>` : ''}</div>`;
          C.ui.querySelectorAll('[data-k]').forEach((q) => (q.onclick = () => go(+q.dataset.k)));
        },
      };
    },
  });
})();
