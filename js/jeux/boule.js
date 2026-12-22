/* Boule Clicker : faire grossir sa boule au clic, acheter des améliorations, gêner les autres. Habillage : gélatine pastel. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U;
  const UP = [
    { k: 'f', n: 'Doigt musclé', d: '+1 par clic', c: 15, g: 1.45, i: '💪' }, { k: 'a', n: 'Bulles automatiques', d: '+2 par seconde', c: 30, g: 1.38, i: '🫧' },
    { k: 'c', n: 'Coup de chance', d: '+4 % de clics ×8', c: 80, g: 1.7, i: '🍀', max: 8 }, { k: 'x', n: 'Pompe à air', d: '+15 par seconde', c: 400, g: 1.42, i: '⛽' }, { k: 's', n: 'Aiguille', d: 'Le premier perd 10 % et ne clique plus 3 s', c: 60, g: 1.6, i: '📌' },
  ];
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.s = P.map(() => ({ m: 0, f: 0, a: 0, c: 0, x: 0, s: 0, st: 0, tk: 20, bt: 0 })); }
    cost(i, u) { return Math.round(u.c * Math.pow(u.g, this.s[i][u.k])); }
    gain(i, v) { this.s[i].m += v; this.sc[i] = Math.floor(this.s[i].tot = (this.s[i].tot || 0) + v); }
    click(i) { const s = this.s[i]; if (s.st > 0 || s.tk < 1) return; s.tk--; const cr = Math.random() < s.c * 0.04; this.gain(i, (1 + s.f) * (cr ? 8 : 1) * this.cfg.power); if (cr) this.ev('pick', 0, 0, i); }
    buy(i, k) { const u = UP[k], s = this.s[i]; if (!u || (u.max && s[u.k] >= u.max)) return; const c = this.cost(i, u); if (s.m < c) return; if (u.k === 's') { if (!this.cfg.sabotage) return; const l = this.active().filter((j) => j !== i).sort((a, b) => this.sc[b] - this.sc[a])[0]; if (l === undefined) return; const t = this.s[l]; t.tot *= 0.9; this.sc[l] = Math.floor(t.tot); t.st = 3; this.say(`${this.P[i].name} pique la boule de ${this.P[l].name} !`); this.ev('boom', 0, 0, l); } s.m -= c; s[u.k]++; }
    input(i, a) { if (a.t === 'c') this.click(i); else if (a.t === 'b') this.buy(i, a.k | 0); }
    step(dt) {
      this.s.forEach((s, i) => {
        if (this.P[i].out) return; s.tk = Math.min(8, s.tk + dt * 14); s.st = Math.max(0, s.st - dt); this.gain(i, (s.a * 2 + s.x * 15) * dt * this.cfg.power);
        if (this.bot(i) && (s.bt -= dt) < 0) { s.bt = 1 / [3, 5, 7.5][this.cfg.bot] * U.rnd(0.7, 1.3); this.click(i); if (Math.random() < 0.12) { const o = [0, 1, 1, 2, 3, 3, 4].filter((k) => s.m >= this.cost(i, UP[k])); if (o.length) this.buy(i, U.pick(o)); } }
      });
      const l = this.cfg.duration - this.t; this.info = `Objectif ${this.cfg.goal} · ${Math.max(0, Math.ceil(l))} s`; if (l <= 0 || this.sc.some((x) => x >= this.cfg.goal)) this.finish();
    }
    view(i) { const s = this.s[i]; return { m: s ? Math.floor(s.m) : 0, u: s ? UP.map((u) => [s[u.k], this.cost(i, u)]) : [], st: this.s.map((x) => (x.st > 0 ? 1 : 0)), r: s ? (s.a * 2 + s.x * 15) * this.cfg.power : 0 }; }
  }
  GM.engine('boule', {
    create: (c, P) => new G(c, P), hud: 'left', perPlayer: true, cursor: 'pointer', pads: 'F',
    keys: 'Clic ou {F} sur ta boule, [1] à [5] pour acheter',
    theme: { bg: '#ffd9ec', fg: '#5b2a5f', ac: '#ff6fae', panel: 'rgba(255,255,255,.82)', font: "'Baloo 2',sans-serif", gfont: 'Baloo+2:wght@500;800', rad: '26px' },
    client(C) {
      let sq = 0, v = null, fl = [], t = 0; C.ui.innerHTML = C.me < 0 ? '' : `<div class="shop"><h4>Boutique · <b id="bM">0</b></h4>${UP.map((u, k) => `<button type="button" data-k="${k}" ${u.k === 's' && !C.cfg.sabotage ? 'hidden' : ''}><i>${u.i}</i><span><b>${u.n}</b><small>${u.d}</small></span><em></em></button>`).join('')}</div>`;
      C.ui.querySelectorAll('.shop button').forEach((b) => (b.onclick = () => { C.send({ t: 'b', k: +b.dataset.k }); b.blur(); }));
      const go = () => { if (C.me < 0 || !v || v.st[C.me]) return; sq = 1; C.send({ t: 'c' }); C.sfx('pop'); fl.push([C.mx, C.my, 0.8, `+${1 + (v.u[0] ? v.u[0][0] : 0)}`]); };
      return {
        press: go, key(k, e) { if (k === 'F' && !e.repeat) go(); const m = /^Digit([1-5])$/.exec(k); if (m) C.send({ t: 'b', k: m[1] - 1 }); },
        fx(e) { if (e.s === 'pick' && e.d === C.me) fl.push([C.W / 2, C.H / 2 - 120, 1.2, 'CHANCE ×8']); },
        draw(c, w, h, g, dt) {
          v = g; t += dt; sq *= Math.pow(0.0008, dt); const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ffd9ec'); gr.addColorStop(0.5, '#e2dcff'); gr.addColorStop(1, '#c9f2f0'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
          c.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 20; i++) { U.circ(c, (i * 173) % w, h - ((t * 26 + i * 97) % (h + 80)) + 40, 8 + i % 5 * 6); c.fill(); }
          const G = C.cfg.goal, big = (s) => 0.32 + 0.68 * Math.sqrt(Math.min(1, s / G)), R = Math.min(w, h) * 0.27, ball = (x, y, r, col, skin, st) => { c.save(); c.translate(x, y); c.fillStyle = 'rgba(91,42,95,.16)'; c.beginPath(); c.ellipse(0, r * 1.05, r * 0.8, r * 0.14, 0, 0, 7); c.fill(); const g2 = c.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r); g2.addColorStop(0, '#fff'); g2.addColorStop(0.35, col); g2.addColorStop(1, U.shade(col, -0.25)); c.fillStyle = g2; c.beginPath(); for (let a = 0; a <= 6.3; a += 0.1) { const q = r * (1 + Math.sin(a * 3 + t * 3) * 0.018 + sq * 0.05 * Math.sin(a * 2 + t * 30)); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(-r * 0.4, -r * 0.5, r * 0.2, r * 0.11, -0.7, 0, 7); c.fill(); c.font = `${r * 0.7}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(st ? '😵' : skin || '🙂', 0, r * 0.08); c.restore(); };
          const me = C.me >= 0 ? C.me : 0, S = C.snap.sc; ball(w / 2, h * 0.46, R * big(S[me]) * (1 + sq * 0.07) + 40, C.P[me].color, C.P[me].skin, g.st[me]);
          const o = C.P.map((_, i) => i).filter((i) => i !== me && !C.P[i].out); o.forEach((i, k) => { const x = w / 2 + (k - (o.length - 1) / 2) * Math.min(120, w / (o.length + 1)), r = 12 + 34 * big(S[i]); ball(x, h - 110, r, C.P[i].color, C.P[i].skin, g.st[i]); c.fillStyle = '#5b2a5f'; c.font = '600 13px "Baloo 2",sans-serif'; c.fillText(C.P[i].name, x, h - 48); });
          fl = fl.filter((f) => (f[2] -= dt) > 0); c.fillStyle = '#5b2a5f'; c.font = '800 28px "Baloo 2",sans-serif'; c.textAlign = 'center'; for (const f of fl) { c.globalAlpha = Math.min(1, f[2] * 2); c.fillText(f[3], f[0], f[1] - (0.8 - f[2]) * 70); } c.globalAlpha = 1;
          if (C.me >= 0) { const b = document.getElementById('bM'); if (b) b.textContent = `${g.m} (+${Math.round(g.r)}/s)`; C.ui.querySelectorAll('.shop button').forEach((x, k) => { const [n, p] = g.u[k]; const mx = UP[k].max && n >= UP[k].max; x.classList.toggle('no', mx || g.m < p); const tx = mx ? 'max' : `${p}${n ? ` · niv. ${n}` : ''}`; const em = x.querySelector('em'); if (em.textContent !== tx) em.textContent = tx; }); }
        },
      };
    },
  });
})();
