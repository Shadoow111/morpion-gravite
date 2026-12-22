/* Cinq Dés : trois lancers, treize cases à remplir. Habillage : carnet de score, dés translucides, menthe et framboise. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U;
  const CAT = ['Total des 1', 'Total des 2', 'Total des 3', 'Total des 4', 'Total des 5', 'Total des 6', 'Brelan', 'Carré', 'Full', 'Petite suite', 'Grande suite', 'Cinq pareils', 'Chance'];
  function pt(d, k) { const n = [0, 0, 0, 0, 0, 0, 0], s = d.reduce((a, b) => a + b, 0); for (const x of d) n[x]++; const m = Math.max(...n), run = (l) => [1, 2, 3].some((a) => a + l <= 7 && Array.from({ length: l }, (_, i) => n[a + i]).every(Boolean)); if (k < 6) return n[k + 1] * (k + 1); return [m >= 3 ? s : 0, m >= 4 ? s : 0, (n.includes(3) && n.includes(2)) || m === 5 ? 25 : 0, run(4) ? 30 : 0, run(5) ? 40 : 0, m === 5 ? 50 : 0, s][k - 6]; }
  const AVG = [2, 5, 8.5, 12, 15, 19, 21, 13, 21, 18, 18, 14, 22];
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.g = P.map(() => Array(13).fill(-1)); this.turn = this.nextTurn(-1); this.nw(); }
    nw() { this.d = [0, 0, 0, 0, 0]; this.k = [0, 0, 0, 0, 0]; this.n = 0; this.tm = 45; this.bt = U.rnd(0.5, 0.9); const t = Math.min(...this.active().map((i) => this.g[i].filter((x) => x >= 0).length)); this.info = `Tour ${Math.min(13, t + 1)}/13`; }
    roll() { if (this.n >= this.cfg.rolls) return; this.d = this.d.map((x, i) => (this.k[i] && this.n ? x : U.int(1, 6))); this.n++; this.rl = (this.rl || 0) + 1; this.ev('hit'); }
    put(k) { const g = this.g[this.turn]; if (!this.n || !(k >= 0 && k < 13) || g[k] >= 0) return; g[k] = pt(this.d, k); const up = g.slice(0, 6).reduce((a, b) => a + Math.max(0, b), 0); this.sc[this.turn] = g.reduce((a, b) => a + Math.max(0, b), 0) + (up >= 63 ? 35 : 0); this.ev(g[k] ? 'pick' : 'bad'); if (g[k] === 50 && k === 11) this.say(`Cinq pareils pour ${this.P[this.turn].name} !`); if (this.active().every((i) => this.g[i].every((x) => x >= 0))) return this.finish(); let j = this.turn; for (let q = 0; q < this.P.length; q++) { j = this.nextTurn(j); if (this.g[j].some((x) => x < 0)) break; } this.turn = j; this.nw(); }
    input(i, a) { if (i !== this.turn) return; if (a.t === 'r') this.roll(); if (a.t === 'k' && this.n && a.i >= 0 && a.i < 5) this.k[a.i | 0] ^= 1; if (a.t === 'p') this.put(a.k | 0); }
    best(d) { const g = this.g[this.turn]; let b = -1, v = -1e9; for (let k = 0; k < 13; k++) if (g[k] < 0) { const s = pt(d, k) - AVG[k] + (k < 6 && pt(d, k) >= 3 * (k + 1) ? 6 : 0); if (s > v) { v = s; b = k; } } return [b, v]; }
    step(dt) {
      this.tm -= dt; if (this.tm <= 0) { if (!this.n) this.roll(); return this.put(this.best(this.d)[0]); } if (!this.bot(this.turn) || (this.bt -= dt) > 0) return; this.bt = U.rnd(0.6, 1); if (!this.n) return this.roll(); const [k, v] = this.best(this.d); if (this.n >= this.cfg.rolls || (v > 8 && this.cfg.bot)) return this.put(k);
      const lv = this.cfg.bot; if (lv === 0) { this.k = this.d.map(() => (Math.random() < 0.45 ? 1 : 0)); return this.roll(); } let bm = 0, bv = -1e9; for (let m = 0; m < 32; m++) { let s = 0; const N = lv === 1 ? 8 : 24; for (let q = 0; q < N; q++) s += this.best(this.d.map((x, i) => (m >> i & 1 ? x : U.int(1, 6))))[1]; if (s / N > bv) { bv = s / N; bm = m; } } if (bm === 31) return this.put(k); this.k = this.d.map((_, i) => (bm >> i & 1)); this.roll();
    }
    drop(i) { if (i === this.turn && this.active().length) { this.turn = this.nextTurn(i); if (this.g[this.turn].every((x) => x >= 0)) return this.finish(); this.nw(); } }
    view() { return { d: this.d, k: this.k, n: this.n, m: this.cfg.rolls, g: this.g, r: this.rl || 0, tm: Math.max(0, Math.ceil(this.tm)) }; }
  }
  const PIP = { 1: [[50, 50]], 2: [[27, 27], [73, 73]], 3: [[25, 25], [50, 50], [75, 75]], 4: [[27, 27], [73, 27], [27, 73], [73, 73]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]], 6: [[27, 24], [27, 50], [27, 76], [73, 24], [73, 50], [73, 76]] };
  const de = (v) => `<svg viewBox="0 0 100 100" aria-hidden="true">${(PIP[v] || []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10"/>`).join('')}</svg>`;
  GM.engine('des', {
    create: (c, P) => new G(c, P), dom: true, nocount: true, hud: 'top', fixedOrder: true, hz: 6,
    keys: 'Lance, clique sur les dés à garder, relance, puis choisis une case de ta colonne. 63 points en haut = 35 de bonus',
    theme: { bg: '#bfe8d9', fg: '#3b1f3a', ac: '#d81e5b', panel: '#ffffff', font: "'Fredoka',sans-serif", gfont: 'Fredoka:wght@600', rad: '14px' },
    client(C) {
      let sig = '', lr = 0; return { draw(c, w, h, g) {
        const e = C.ui.querySelector('#deT'); if (e) e.textContent = `${g.tm} s`; const tu = C.snap.tu, k = JSON.stringify([Object.assign({}, g, { tm: 0 }), tu]); if (k === sig) return; sig = k; const me = tu === C.me, rolled = g.r !== lr; lr = g.r;
        const tot = (i) => g.g[i].slice(0, 6).reduce((a, b) => a + Math.max(0, b), 0), row = (q) => `<tr><th>${CAT[q]}</th>${C.P.map((p, i) => { const v = g.g[i][q]; return `<td class="${i === tu ? 'on' : ''}">${v >= 0 ? v : i === tu && g.n ? `<button type="button" data-p="${q}" ${me ? '' : 'disabled'}>${pt(g.d, q)}</button>` : ''}</td>`; }).join('')}</tr>`;
        C.ui.innerHTML = `<div class="de"><div class="de-g"><p class="cons">${me ? (g.n ? (g.n < g.m ? 'Garde des dés et relance, ou remplis une case' : 'Choisis une case') : 'À toi de lancer !') : `${U.esc(C.name(tu))} joue`} <em id="deT">${g.tm} s</em></p><div class="de-d">${g.d.map((d, i) => `<button type="button" data-k="${i}" class="${g.k[i] ? 'garde' : rolled && d ? 'roule' : ''}" ${me && g.n && g.n < g.m ? '' : 'disabled'} aria-label="Dé ${d || 'à lancer'}">${de(d)}</button>`).join('')}</div><button type="button" class="big" id="deR" ${me && g.n < g.m ? '' : 'disabled'}>${g.n ? `Relancer (${g.m - g.n})` : 'Lancer les dés'}</button></div><div class="de-s"><table><thead><tr><th></th>${C.P.map((p, i) => `<th style="--c:${p.color}" class="${i === tu ? 'on' : ''}">${U.esc(p.name)}</th>`).join('')}</tr></thead><tbody>${[0, 1, 2, 3, 4, 5].map(row).join('')}<tr class="bo"><th>Bonus (63)</th>${C.P.map((_, i) => `<td>${tot(i) >= 63 ? '+35' : `${tot(i)}/63`}</td>`).join('')}</tr>${[6, 7, 8, 9, 10, 11, 12].map(row).join('')}</tbody></table></div></div>`;
        C.ui.querySelector('#deR').onclick = () => C.send({ t: 'r' }); C.ui.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => C.send({ t: 'k', i: +b.dataset.k }))); C.ui.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => C.send({ t: 'p', k: +b.dataset.p })));
      } };
    },
  });
})();
