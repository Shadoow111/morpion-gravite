/* Huit Américain : se débarrasser de ses cartes. Règles populaires du jeu de 52 cartes. Habillage : bistrot, tapis bordeaux, laiton. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, F = ['♠', '♥', '♦', '♣'], R = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'V', 'D', 'R'], NF = ['pique', 'cœur', 'carreau', 'trèfle'];
  const su = (c) => Math.floor((c % 52) / 13), rk = (c) => (c % 52) % 13 + 1, pts = (c) => { const r = rk(c); return r === 8 ? 50 : r === 1 || r === 2 ? 20 : r > 10 ? 10 : r; };
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.r = 0; this.f0 = U.int(0, P.length - 1); this.deal(); }
    deal() { this.r++; this.pk = U.shuffle(Array.from({ length: this.P.length > 4 ? 104 : 52 }, (_, i) => i)); this.h = this.P.map((p) => (p.out ? [] : this.pk.splice(0, this.cfg.hand))); let k = this.pk.findIndex((c) => ![1, 2, 7, 8].includes(rk(c))); this.top = this.pk.splice(k, 1)[0]; this.ds = []; this.s = su(this.top); this.pd = 0; this.dir = 1; this.f0 = this.nextTurn(this.f0); this.turn = this.f0; this.n = 0; this.w8 = 0; this.nw(); }
    nw() { this.dr = false; this.tm = this.cfg.turnTime; this.bt = U.rnd(0.9, 1.8); this.info = `Manche ${this.r}/${this.cfg.rounds}`; }
    ok(c) { const r = rk(c); if (this.pd) return r === 2; return r === 8 || su(c) === this.s || r === rk(this.top); }
    adv(k) { const n = this.P.length; for (let q = 0; q < k; q++) { let j = this.turn; do j = (j + this.dir + n) % n; while (this.P[j].out); this.turn = j; } if (++this.n > 500) return this.end(this.active().sort((a, b) => this.h[a].length - this.h[b].length)[0]); this.nw(); }
    draw(i, n) { for (let k = 0; k < n; k++) { if (!this.pk.length) { this.pk = U.shuffle(this.ds); this.ds = []; } if (!this.pk.length) return; this.h[i].push(this.pk.pop()); } }
    play(i, c, s) {
      const k = this.h[i].indexOf(c); if (k < 0 || !this.ok(c)) return; this.h[i].splice(k, 1); this.ds.push(this.top); this.top = c; this.s = su(c); const r = rk(c); this.ev('tock'); if (r === 8) { this.s = s >= 0 && s < 4 ? s | 0 : su(c); this.say(`${this.P[i].name} demande ${NF[this.s]}`); }
      if (!this.h[i].length) return this.end(i); if (this.h[i].length === 1) { this.say(`${this.P[i].name} : dernière carte !`); this.ev('pop'); }
      const two = this.active().length === 2; if (r === 2) this.pd += 2; if (r === 1) { this.dir *= -1; if (!two) this.say('L’as change le sens du jeu'); } if (r === 7 || (r === 1 && two)) { this.say('Un tour sauté !'); this.adv(2); } else this.adv(1);
    }
    take(i) { if (this.pd) { this.draw(i, this.pd); this.say(`${this.P[i].name} pioche ${this.pd} cartes`); this.pd = 0; this.ev('bad'); return this.adv(1); } if (this.dr) return this.adv(1); this.draw(i, 1); this.dr = true; this.ev('tick'); this.bt = 0.8; if (!this.h[i].some((c) => this.ok(c))) this.adv(1); }
    end(i) { let p = 0; this.h.forEach((h, j) => { if (j !== i) for (const c of h) p += pts(c); }); this.sc[i] += p; this.wn = i; this.w8 = 4.5; this.ev('win'); this.say(`${this.P[i].name} gagne la manche : +${p}`); }
    input(i, a) { if (i !== this.turn || this.w8) return; if (a.t === 'c') this.play(i, a.c | 0, a.s === undefined ? -1 : a.s | 0); if (a.t === 'p') this.take(i); }
    step(dt) { if (this.w8 > 0) { this.w8 -= dt; if (this.w8 <= 0) { this.w8 = 0; if (this.r >= this.cfg.rounds) this.finish(); else this.deal(); } return; } this.tm -= dt; const i = this.turn, bot = this.bot(i); if (this.tm <= 0 || (bot && (this.bt -= dt) <= 0)) { const l = this.h[i].filter((c) => this.ok(c)); if (!bot || !l.length) return this.take(i); const n = [0, 0, 0, 0]; for (const c of this.h[i]) if (rk(c) !== 8) n[su(c)]++; const next = this.h[(i + this.dir + this.P.length) % this.P.length].length, v = (c) => { const r = rk(c); return this.cfg.bot === 0 ? Math.random() : (r === 8 ? -40 : 0) + n[su(c)] * 3 + pts(c) * 0.4 + (this.cfg.bot === 2 && next <= 2 && (r === 2 || r === 7) ? 60 : 0); }; this.play(i, l.sort((a, b) => v(b) - v(a))[0], n.indexOf(Math.max(...n))); } }
    drop(i) { this.pk.unshift(...this.h[i]); this.h[i] = []; if (i === this.turn && !this.w8 && this.active().length > 1) this.adv(1); }
    view(i) { const me = i === this.turn && !this.w8; return { h: this.h[i] || [], ok: me ? this.h[i].filter((c) => this.ok(c)) : [], n: this.h.map((h) => h.length), t: this.top, s: this.s, pd: this.pd, d: this.dir, dr: me && this.dr ? 1 : 0, w: this.w8 > 0 ? this.wn : -1, all: this.w8 > 0 ? this.h : null, tm: Math.max(0, Math.ceil(this.tm)) }; }
  }
  const card = (c, x) => `<button type="button" class="cj ${su(c) === 1 || su(c) === 2 ? 'rg' : ''}" ${x || ''}><b>${R[rk(c) - 1]}<br>${F[su(c)]}</b><span>${F[su(c)]}</span></button>`;
  GM.engine('huit', {
    create: (c, P) => new G(c, P), dom: true, nocount: true, hud: 'left', perPlayer: true, hz: 6, fixedOrder: true,
    keys: 'Même couleur ou même valeur. 8 : choisis la couleur · 2 : +2 cumulables · 7 : saute un tour · As : change le sens',
    theme: { bg: '#5a1423', fg: '#f9ecd2', ac: '#e0b050', panel: 'rgba(44,8,16,.9)', font: "'Limelight',serif", gfont: 'Limelight', rad: '8px' },
    client(C) {
      let sig = '', pk = -1; return { draw(c, w, h, g) {
        const e = C.ui.querySelector('#htT'); if (e) e.textContent = `${g.tm} s`; const tu = C.snap.tu, k = JSON.stringify([Object.assign({}, g, { tm: 0 }), tu, pk]); if (k === sig) return; sig = k; const me = tu === C.me && g.w < 0; if (!me || !g.h.includes(pk)) pk = -1;
        const adv = C.P.map((p, i) => (i === C.me || C.snap.out[i] ? '' : `<div class="ht-j ${i === tu && g.w < 0 ? 'on' : ''}" style="--c:${p.color}"><b>${U.esc(p.name)}</b><div>${g.all ? g.all[i].map((x) => card(x, 'disabled')).join('') : `<i></i>`.repeat(Math.min(12, g.n[i]))}</div><em>${g.n[i]} carte${g.n[i] > 1 ? 's' : ''}</em></div>`)).join(''), msg = g.w >= 0 ? `${U.esc(C.name(g.w))} n’a plus de cartes !` : me ? (g.pd ? `Contre avec un 2, ou pioche ${g.pd} cartes` : g.dr ? 'Joue la carte piochée ou passe' : g.ok.length ? 'À toi de jouer' : 'Rien à jouer : pioche') : `Au tour de ${U.esc(C.name(tu))}`;
        const s = g.h.slice().sort((a, b) => su(a) - su(b) || rk(a) - rk(b)); C.ui.innerHTML = `<div class="ht"><div class="ht-a">${adv}</div><div class="ht-m"><button type="button" class="cj pioche" id="htP" ${me ? '' : 'disabled'}><span>${g.pd ? '+' + g.pd : g.dr ? 'Passer' : 'Piocher'}</span></button>${card(g.t, 'disabled')}<div class="ht-c ${g.s === 1 || g.s === 2 ? 'rg' : ''}"><small>Couleur</small><b>${F[g.s]}</b><small>${g.d > 0 ? '↻' : '↺'}</small></div></div><p class="cons">${msg} <em id="htT">${g.tm} s</em></p>${pk >= 0 ? `<div class="ht-f">${F.map((f, i) => `<button type="button" data-f="${i}" class="${i === 1 || i === 2 ? 'rg' : ''}">${f}</button>`).join('')}</div>` : ''}<div class="ht-h">${s.map((x) => card(x, `data-c="${x}" ${g.ok.includes(x) ? '' : 'disabled'}`)).join('')}</div></div>`;
        C.ui.querySelector('#htP').onclick = () => C.send({ t: 'p' }); C.ui.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { const x = +b.dataset.c; if (rk(x) === 8) { pk = x; sig = ''; } else C.send({ t: 'c', c: x }); })); C.ui.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { C.send({ t: 'c', c: pk, s: +b.dataset.f }); pk = -1; }));
      } };
    },
  });
})();
