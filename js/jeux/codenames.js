/* Codenames : deux équipes, vingt-cinq mots, un maître-espion par camp qui donne un mot et un nombre.
   Mots dans codenames-mots.js. Comme en version web, on montre un mot du doigt avant de le révéler. Habillage : table de renseignement. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, INF = 10;
  const NEUTRE = 2, TUEUR = 3; // 0 et 1 : les deux équipes
  const plat = (s) => U.norm(s).replace(/ /g, '');

  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.r = 0; this.gagne = [0, 0]; this.deb = U.int(0, 1); this.chefs = [-1, -1]; this.vus = new Set(); this.next(); }
    camp(t) { return this.active().filter((i) => this.P[i].team === t); }
    next() {
      if (this.gagne.some((n) => n >= this.cfg.manches)) return this.finish();
      this.r++; this.ph = 'roles'; this.tm = 25; this.veut = {}; this.info = this.cfg.manches > 1 ? `Manche ${this.r} · ${this.cfg.manches} à gagner` : ''; this.deb = 1 - this.deb; this.tt = this.deb; this.res = null; this.log = []; this.pt = this.P.map(() => -1); this.turn = -1;
      const M = GM.CNMOTS.mots, perso = U.liste(this.cfg.mots, /[\n,;]+/, 1000, 20), neufs = perso.filter((m) => !this.vus.has(m)); let l = perso.length && this.cfg.melange === 'seuls' ? U.shuffle(perso.slice()) : U.brasse(neufs.length ? neufs : perso, new Array(100).fill(null), 0.28).slice(0, 25).filter(Boolean);
      const deja = new Set(l.map(plat)); for (const m of U.shuffle(M.slice())) { if (l.length >= 25) break; if (!deja.has(plat(m)) && !this.vus.has(m)) { l.push(m); deja.add(plat(m)); } }
      this.mots = U.shuffle(l).slice(0, 25); this.mots.forEach((m) => this.vus.add(m)); if (this.vus.size > M.length - 60) this.vus.clear();
      this.cle = U.shuffle([...new Array(9).fill(this.tt), ...new Array(8).fill(1 - this.tt), ...new Array(7).fill(NEUTRE), TUEUR]); this.vu = this.cle.map(() => 0);
    }
    /** Fin du choix des rôles : un volontaire par camp, sinon quelqu'un qui n'a pas dit non. */
    distribuer() {
      for (const t of [0, 1]) { const l = this.camp(t), v = l.filter((i) => this.veut[i] === 1), libres = l.filter((i) => this.veut[i] === undefined && i !== this.chefs[t]), b = l.filter((i) => this.bot(i)); this.chefs[t] = U.pick(v.length ? v : libres.filter((i) => !this.bot(i)).length && !b.length ? libres.filter((i) => !this.bot(i)) : b.length ? b : l); }
      this.tour(this.deb);
    }
    tour(t) { this.tt = t; this.ph = 'indice'; this.ind = null; this.pt = this.P.map(() => -1); this.turn = this.chefs[t]; this.tm = this.cfg.clueTime || Infinity; this.bt = U.rnd(3, 6); }
    reste(t) { return this.cle.filter((c, k) => c === t && !this.vu[k]).length; }
    /** Pourquoi un indice est refusé, ou '' s'il est bon. */
    refus(m) {
      const p = plat(m); if (!p || !/^[\p{L}\d'’-]+$/u.test(m)) return 'Un seul mot, sans espace'; const x = this.mots.find((w, k) => { const q = plat(w); return !this.vu[k] && (q === p || (p.length > 2 && q.includes(p)) || (q.length > 2 && p.includes(q))); }); return x ? `Interdit : « ${x} » est sur la table` : '';
    }
    indice(m, n) { this.ind = [m, n]; this.log.push([this.tt, m, n, []]); this.essais = n === 0 || n === INF ? 99 : n + 1; this.fait = 0; this.ph = 'deviner'; this.turn = -1; this.tm = this.cfg.guessTime || Infinity; this.bt = U.rnd(4, 7); this.ev('message'); }
    devineurs(t) { return this.camp(t).filter((i) => i !== this.chefs[t]); }
    input(i, a) {
      const t = this.P[i].team;
      if (a.t === 'role' && this.ph === 'roles') { this.veut[i] = a.v ? 1 : 0; this.ev('tick'); if (this.active().every((j) => this.bot(j) || this.veut[j] !== undefined)) this.tm = Math.min(this.tm, 0.6); return; }
      if (t !== this.tt) return;
      if (a.t === 'ind' && this.ph === 'indice' && i === this.chefs[t]) { const m = U.ligne(a.m, 24); if (Number.isInteger(a.n) && a.n >= 0 && a.n <= INF && !this.refus(m)) this.indice(m, a.n); return; }
      if (this.ph !== 'deviner' || i === this.chefs[t]) return;
      if (a.t === 'pt' && Number.isInteger(a.k) && this.cle[a.k] !== undefined && !this.vu[a.k]) { this.pt[i] = this.pt[i] === a.k ? -1 : a.k; this.ev('tick'); }
      if (a.t === 'ok' && Number.isInteger(a.k) && this.pt[i] === a.k) this.reveler(a.k, i);
      if (a.t === 'stop' && this.fait) this.tour(1 - this.tt);
    }
    reveler(k, i) {
      if (this.cle[k] === undefined || this.vu[k]) return; const c = this.cle[k], t = this.tt; this.vu[k] = 1; this.fait++; this.pt = this.pt.map((x) => (x === k ? -1 : x)); this.log[this.log.length - 1][3].push([this.mots[k], c]); this.der = k; const N = this.P[i].name;
      if (c === TUEUR) return this.fin(1 - t, `${N} a réveillé l’assassin : « ${this.mots[k]} »`);
      for (const x of [t, 1 - t]) if (!this.reste(x)) return this.fin(x, `Tous les agents ${this.teams[x].n.toLowerCase()}s sont trouvés`);
      this.ev(c === t ? 'pick' : 'bad'); if (c !== t || this.fait >= this.essais) this.tour(1 - t); else { this.tm = Math.max(this.tm, 30); this.bt = U.rnd(3, 6); }
    }
    fin(t, pourquoi) { this.gagne[t]++; this.sc[this.chefs[t]]++; this.res = [t, pourquoi]; this.ph = 'bilan'; this.tm = 11; this.turn = -1; this.ev('win'); this.deb = t; } // la revanche commence chez les perdants
    step(dt) {
      this.tm -= dt; if (this.ph === 'roles') { if (this.tm <= 0 || this.active().every((i) => this.bot(i))) this.distribuer(); return; } if (this.ph === 'bilan') { if (this.tm <= 0) this.next(); return; }
      if (this.ph === 'indice') { const b = this.bot(this.chefs[this.tt]); if (b && (this.bt -= dt) <= 0) this.indice(...this.pense()); else if (this.tm <= 0) { this.say('Pas d’indice : à l’autre équipe'); this.tour(1 - this.tt); } return; }
      if (this.tm <= 0) { this.say('Temps écoulé'); return this.tour(1 - this.tt); }
      const l = this.devineurs(this.tt), seuls = l.every((i) => this.bot(i)); if (!l.length) return this.tour(1 - this.tt); if ((this.bt -= dt) > 0) return; this.bt = U.rnd(2.5, 5);
      if (!seuls) { const b = l.find((i) => this.bot(i) && this.pt[i] < 0); if (b !== undefined && this.fait < 1) this.pt[b] = this.flair(b); return; } // des humains décident : les robots montrent seulement leur idée
      const i = U.pick(l), pris = this.pt.findIndex((k, j) => k >= 0 && l.includes(j)); if (pris >= 0) return this.reveler(this.pt[pris], pris); if (this.fait && this.fait >= Math.min(this.ind[1] || 1, 4)) return this.tour(1 - this.tt); this.pt[i] = this.flair(i); this.bt = 1.6;
    }
    /** Indice d'un robot : le thème qui couvre le plus de mots à lui sans danger. */
    pense() {
      const t = this.tt; this.bot(this.chefs[t]); const lv = this.cfg.bot, dit = this.log.map((x) => plat(x[1])), l = [];
      for (const [nom, w] of GM.CNMOTS.themes) { const m = nom.replace(/ /g, '-'); if (dit.includes(plat(m)) || this.refus(m)) continue; let s = 0, n = 0; this.mots.forEach((x, k) => { if (this.vu[k] || !w.includes(x)) return; const c = this.cle[k]; if (c === t) { n++; s += 1; } else s -= c === TUEUR ? 9 : c === NEUTRE ? 0.7 : 1.5; }); if (n) l.push([s + Math.random() * [1.6, 0.6, 0.1][lv], m, Math.min(n, 4)]); }
      l.sort((a, b) => b[0] - a[0]); return l.length ? l[0].slice(1) : ['Mystère', 1];
    }
    /** Mot que le robot i montrerait : ceux du thème s'il reconnaît l'indice, sinon son intuition. */
    flair(i) {
      this.bot(i); const p = plat(this.ind[0]), th = GM.CNMOTS.themes.find(([n]) => plat(n) === p), l = this.mots.map((_, k) => k).filter((k) => !this.vu[k]), v = th ? l.filter((k) => th[1].includes(this.mots[k])) : []; if (v.length) return U.pick(v);
      const bons = l.filter((k) => this.cle[k] === this.tt); return Math.random() < [0.4, 0.6, 0.78][this.cfg.bot] ? U.pick(bons) : U.pick(l);
    }
    drop() {
      if (this.over) return; for (const t of [0, 1]) if (this.camp(t).length < (this.ph === 'roles' ? 1 : 2)) { this.sc[(this.camp(1 - t)[0])]++; return this.finish(`${this.teams[1 - t].n} : victoire !`); }
      if (this.ph === 'roles' || this.ph === 'bilan') return; for (const t of [0, 1]) if (this.P[this.chefs[t]].out) { this.chefs[t] = U.pick(this.camp(t)); this.say(`${this.P[this.chefs[t]].name} devient maître-espion`); if (this.ph === 'indice' && this.tt === t) this.tour(t); }
    }
    view(i) {
      const tout = this.ph === 'bilan' || !!this.over || (this.ph !== 'roles' && i >= 0 && this.chefs.includes(i));
      return { ph: this.ph, r: this.r, m: this.ph === 'roles' ? [] : this.mots, k: this.ph === 'roles' ? [] : this.cle.map((c, k) => (tout || this.vu[k] ? c : -1)), v: this.vu, t: this.tt, ch: this.ph === 'roles' ? [-1, -1] : this.chefs, n: [this.reste(0), this.reste(1)], w: this.gagne, i: this.ind, e: this.ph === 'deviner' ? this.essais - this.fait : 0, f: this.fait || 0, pt: this.pt, l: this.log, vx: Object.entries(this.veut).map(([a, b]) => [+a, b]), res: this.res, d: this.der === undefined ? -1 : this.der, tm: this.tm === Infinity ? -1 : Math.max(0, Math.ceil(this.tm)) };
    }
  }

  const AGENT = [
    '<path d="M50 14q15 0 15 17 0 9-5 14 22 5 24 25H16q2-20 24-25-5-5-5-14 0-17 15-17z" fill="rgba(0,0,0,.28)"/><path d="M28 22q22-9 44 0l-6-12q-16-6-32 0z" fill="rgba(0,0,0,.42)"/>',
    '<path d="M50 14q15 0 15 17 0 9-5 14 22 5 24 25H16q2-20 24-25-5-5-5-14 0-17 15-17z" fill="rgba(0,0,0,.28)"/><path d="M36 28h12v7H36zM52 28h12v7H52zM46 30h8" fill="rgba(0,0,0,.5)" stroke="rgba(0,0,0,.5)" stroke-width="2"/>',
    '<path d="M50 16q14 0 14 16 0 9-5 13 18 5 20 25H21q2-20 20-25-5-4-5-13 0-16 14-16z" fill="rgba(90,70,40,.22)"/>',
    '<path d="M50 12q19 0 19 18 0 9-6 13v9H37v-9q-6-4-6-13 0-18 19-18z" fill="#f2efe6"/><circle cx="42" cy="31" r="5" fill="#111"/><circle cx="58" cy="31" r="5" fill="#111"/><path d="M50 37l-3 6h6zM43 46v6M50 46v6M57 46v6" stroke="#111" stroke-width="2"/><path d="M24 58l52 12M76 58L24 70" stroke="#f2efe6" stroke-width="5"/>',
  ];
  GM.engine('codenames', {
    create: (c, P) => new G(c, P), dom: true, perPlayer: true, nocount: true, hud: 'left', hz: 5,
    keys: 'Clique sur un mot pour le montrer à ton équipe, puis sur « Révéler »',
    theme: { bg: '#26343b', fg: '#22292c', ac: '#e9b44c', panel: 'rgba(244,236,218,.97)', font: "'Barlow Condensed',sans-serif", gfont: 'Barlow+Condensed:wght@500;700', rad: '8px' },
    client(C) {
      const ecran = GM.ecran(C), e = U.esc; let nb = 1, avert = '';
      const jeu = () => C.snap && C.snap.g, eq = (t) => C.cfg.teams[t], moi = () => C.P[C.me], nom = (i) => `<b style="--c:${C.P[i].color}">${e(C.name(i))}</b>`, num = (n) => (n === INF ? '∞' : n);
      function peindre() {
        const g = jeu(); if (!g) return; const me = C.me, T = me >= 0 ? moi().team : -1, chef = me >= 0 && g.ch.includes(me), joue = me >= 0 && T === g.t && !C.snap.ov, dev = joue && g.ph === 'deviner' && !chef;
        ecran([g.ph, g.r, g.v, g.k, g.t, g.ch, g.i, g.e, g.pt, g.vx, g.res, g.w, !!C.snap.ov, nb, avert], () => {
          const camp = (t) => `<section class="cn-e ${g.t === t && g.ph !== 'bilan' && g.ph !== 'roles' ? 'tour' : ''}" style="--k:${eq(t).c}"><h3>${eq(t).n}${g.ph === 'roles' ? '' : `<b title="Mots à trouver">${g.n[t]}</b>`}${C.cfg.manches > 1 ? `<small>${g.w[t]} manche${g.w[t] > 1 ? 's' : ''}</small>` : ''}</h3><ul>${C.P.map((p, i) => (p.team === t ? `<li class="${p.out ? 'out' : ''}">${nom(i)}${g.ch[t] === i ? ' <em>maître-espion</em>' : ''}</li>` : '')).join('')}</ul><ol>${g.l.filter((x) => x[0] === t).map((x) => `<li><b>${e(x[1])} ${num(x[2])}</b> ${x[3].map(([m, c]) => `<i style="--k:${c < 2 ? eq(c).c : c === TUEUR ? '#111' : '#b9a67e'}">${e(m)}</i>`).join(' ')}</li>`).join('')}</ol></section>`;
          if (g.ph === 'roles') { const v = Object.fromEntries(g.vx), r = me >= 0 ? v[me] : undefined; return `<div class="cn">${camp(0)}<div class="cn-c"><div class="cn-r"><h3>Qui sera maître-espion ?</h3><p>Il voit la carte secrète et donne à son équipe un seul mot et un nombre. Les autres devinent.</p>${me >= 0 ? `<div class="cn-b"><button type="button" class="${r === 1 ? 'go' : ''}" data-r="1">Je veux l’être</button><button type="button" class="${r === 0 ? 'go' : ''}" data-r="0">Je préfère deviner</button></div>` : ''}<p>${g.vx.filter((x) => x[1]).map((x) => nom(x[0])).join(', ') || 'Pas encore de volontaire'}${g.vx.some((x) => x[1]) ? ' : volontaire' : ''}</p><em class="cn-tm"></em></div></div>${camp(1)}</div>`; }
          const mots = g.m.map((m, k) => { const c = g.k[k], vu = g.v[k], doigts = g.pt.map((x, i) => (x === k ? i : -1)).filter((i) => i >= 0), mien = me >= 0 && g.pt[me] === k; return `<div class="cn-m c${c} ${vu ? 'vu' : ''} ${k === g.d && vu ? 'der' : ''}" style="${c === 0 || c === 1 ? `--k:${eq(c).c};` : ''}--l:${m.length}"><button type="button" data-m="${k}" ${dev && !vu ? '' : 'disabled'}>${vu ? `<svg viewBox="0 0 100 70" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${AGENT[c]}</svg>` : ''}<span>${e(m)}</span></button>${doigts.length ? `<div class="cn-d">${doigts.map((i) => `<i style="--c:${C.P[i].color}">${e(C.name(i))}</i>`).join('')}</div>` : ''}${mien && dev ? `<button type="button" class="cn-ok" data-ok="${k}">Révéler</button>` : ''}</div>`; }).join('');
          const N = `<b class="cn-q" style="--k:${eq(g.t).c}">${eq(g.t).n}</b>`; let bas = '';
          if (g.ph === 'bilan') bas = `<p class="cn-msg"><b class="cn-q" style="--k:${eq(g.res[0]).c}">${eq(g.res[0]).n}</b> gagne la manche. ${e(g.res[1])}</p>`;
          else if (g.ph === 'indice') bas = joue && chef ? `<p class="cn-msg">Donne un indice : un mot, et combien de mots il vise ${avert ? `<strong>${e(avert)}</strong>` : ''}</p><form class="cn-f"><input name="ind" maxlength="24" autocomplete="off" placeholder="Ton indice" aria-label="Ton indice"><select aria-label="Nombre de mots visés">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0, INF].map((n) => `<option value="${n}" ${n === nb ? 'selected' : ''}>${num(n)}</option>`).join('')}</select><button class="go">Donner</button></form>` : `<p class="cn-msg">${N} ${nom(g.ch[g.t])} cherche un indice…</p>`;
          else bas = `<p class="cn-msg">${N} Indice : <strong class="cn-i">${e(g.i[0])} ${num(g.i[1])}</strong> <small>${g.e > 50 ? 'essais illimités' : `encore ${g.e} essai${g.e > 1 ? 's' : ''}`}</small></p>${dev ? `<button type="button" data-stop ${g.f ? '' : 'disabled'}>Finir le tour</button>` : ''}`;
          return `<div class="cn">${camp(0)}<div class="cn-c"><div class="cn-g ${chef && g.ph !== 'bilan' ? 'cle' : ''} ${g.ph === 'bilan' ? 'cle' : ''}">${mots}</div><div class="cn-bas">${bas}<em class="cn-tm"></em></div></div>${camp(1)}</div>`;
        }, (ui, mem) => {
          ui.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => C.send({ t: 'role', v: +b.dataset.r }))); ui.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => C.send({ t: 'pt', k: +b.dataset.m }))); ui.querySelectorAll('[data-ok]').forEach((b) => (b.onclick = () => C.send({ t: 'ok', k: +b.dataset.ok }))); const st = ui.querySelector('[data-stop]'); if (st) st.onclick = () => C.send({ t: 'stop' });
          const f = ui.querySelector('form'); if (!f) return; const x = f.querySelector('input'), s = f.querySelector('select'); if (!C.touch) x.focus(); s.onchange = () => { nb = +s.value; };
          f.onsubmit = (ev) => { ev.preventDefault(); const g2 = jeu(), m = x.value.trim(), r = m ? G.prototype.refus.call({ mots: g2.m, vu: g2.v }, m) : 'Écris un mot'; if (r !== avert) { avert = r; peindre(); } if (r) return; C.send({ t: 'ind', m, n: nb }); mem.ind = ''; nb = 1; };
        });
      }
      return { draw(c, w, h, g) { if (g.ph !== 'indice') avert = ''; peindre(); const t = C.ui.querySelector('.cn-tm'); if (t) { t.textContent = g.tm < 0 ? '' : `${g.tm} s`; t.classList.toggle('vite', g.tm >= 0 && g.tm <= 15); } } };
    },
  });
})();
