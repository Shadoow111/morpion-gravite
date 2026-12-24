/* A boule clicker : faire grossir son a boule au clic, acheter des améliorations, gêner les autres.
   En solo, partie sans fin avec une sauvegarde sous forme de code à copier. Habillage : gélatine pastel. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U;
  // k : clé d'état, c : prix de départ, g : hausse du prix à chaque achat
  const UP = [
    { k: 'f', n: 'Doigt musclé', d: '+1 par clic', c: 15, g: 1.45, i: '💪' }, { k: 'a', n: 'Courriel automatique', d: '+2 par seconde', c: 30, g: 1.38, i: '✉️' },
    { k: 'c', n: 'Coup de chance', d: '+4 % de clics ×8', c: 80, g: 1.7, i: '🍀', max: 8 }, { k: 'x', n: 'Boîte de réception', d: '+15 par seconde', c: 400, g: 1.42, i: '📥' },
    { k: 'm', n: 'Double-clic', d: 'Clics ×1,5', c: 900, g: 3, i: '🖱️', max: 20 }, { k: 'r', n: 'Robot cliqueur', d: '+1 clic automatique par seconde', c: 1500, g: 1.8, i: '🤖' },
    { k: 'h', n: 'Salle de serveurs', d: '+120 par seconde', c: 5000, g: 1.4, i: '🖥️' }, { k: 'q', n: 'Fibre optique', d: 'Production +20 %', c: 12000, g: 2.4, i: '⚡', max: 40 },
    { k: 'v', n: 'Satellite', d: '+1 500 par seconde', c: 90000, g: 1.42, i: '🛰️' }, { k: 'w', n: 'A boule d’or', d: 'Tous les gains ×2', c: 500000, g: 12, i: '👑', max: 12 },
    { k: 's', n: 'Pourriel', d: 'Le premier perd 10 % et ne clique plus 3 s', c: 60, g: 1.6, i: '📌', ffa: true },
  ];
  const SAV = UP.filter((u) => !u.ffa).map((u) => u.k), clic = (s) => (1 + s.f) * Math.pow(1.5, s.m) * Math.pow(2, s.w), prod = (s) => (s.a * 2 + s.x * 15 + s.h * 120 + s.v * 1500) * Math.pow(1.2, s.q) * Math.pow(2, s.w);
  /** 12 345 678 → 12,3 M. */
  const court = (v) => { v = Math.floor(v); if (v < 1e5) return v.toLocaleString('fr-FR'); const S = [' k', ' M', ' Md', ' B', ' Bd', ' T']; let k = -1; while (v >= 1000 && k < 5) { v /= 1000; k++; } return (v >= 100 ? Math.round(v) : v.toFixed(1).replace('.', ',')) + S[k]; };
  /* Sauvegarde : lettres et chiffres seulement. Chaque nombre en base 36, précédé de sa longueur, puis un contrôle anti-faute de frappe. */
  const somme = (t) => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) % 46656; return h.toString(36).padStart(3, '0'); };
  const coder = (l) => { const t = 'a1' + l.map((v) => { const s = Math.max(0, Math.floor(v)).toString(36); return s.length.toString(36) + s; }).join(''); return (t + somme(t)).toUpperCase(); };
  function decoder(c) { c = String(c).toLowerCase().replace(/[^a-z0-9]/g, ''); if (c.length > 400 || !c.startsWith('a1') || somme(c.slice(0, -3)) !== c.slice(-3)) return null; const l = []; let i = 2; const e = c.length - 3; while (i < e) { const n = parseInt(c[i], 36); l.push(parseInt(c.slice(i + 1, i + 1 + n), 36)); i += 1 + n; } return l.length === SAV.length + 2 && l.every((v) => Number.isFinite(v) && v >= 0) ? l : null; }
  GM.boule = { coder, decoder };
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.solo = c.mode === 'solo'; this.s = P.map(() => Object.assign({ m: 0, tot: 0, st: 0, tk: 20, bt: 0 }, Object.fromEntries(UP.map((u) => [u.k, 0])))); this.s.forEach((s) => { s.m = 0; }); this.b = P.map(() => 0); }
    cost(i, u) { return Math.round(u.c * Math.pow(u.g, this.niv(i, u.k))); }
    niv(i, k) { return k === 'm' ? this.s[i].dc || 0 : this.s[i][k]; } // « m » est déjà la monnaie
    st(i) { const s = this.s[i]; return Object.assign({}, s, { m: s.dc || 0 }); }
    gain(i, v) { const s = this.s[i]; s.m += v; s.tot += v; this.sc[i] = Math.floor(s.tot); }
    click(i, auto) { const s = this.s[i]; if (!auto) { if (s.st > 0 || s.tk < 1) return; s.tk--; } const cr = Math.random() < s.c * 0.04; this.gain(i, clic(this.st(i)) * (cr ? 8 : 1) * this.cfg.power); if (cr && !auto) this.ev('pick', 0, 0, i); }
    buy(i, k) {
      const u = UP[k], s = this.s[i]; if (!u || (u.max && this.niv(i, u.k) >= u.max)) return; const c = this.cost(i, u); if (s.m < c) return;
      if (u.k === 's') { if (this.solo || !this.cfg.sabotage) return; const l = this.active().filter((j) => j !== i).sort((a, b) => this.sc[b] - this.sc[a])[0]; if (l === undefined) return; const t = this.s[l]; t.tot *= 0.9; this.sc[l] = Math.floor(t.tot); t.st = 3; this.say(`${this.P[i].name} noie ${this.P[l].name} sous les pourriels !`); this.ev('boom', 0, 0, l); }
      s.m -= c; if (u.k === 'm') s.dc = (s.dc || 0) + 1; else s[u.k]++;
    }
    load(i, code) { const l = decoder(code), s = this.s[i]; if (!l) { this.say('Ce code de sauvegarde n’est pas valable'); return; } s.m = l[0]; s.tot = l[1]; SAV.forEach((k, n) => { const u = UP.find((x) => x.k === k), v = Math.min(l[n + 2], u.max || 500); if (k === 'm') s.dc = v; else s[k] = v; }); this.sc[i] = Math.floor(s.tot); this.ev('win'); this.say('Sauvegarde chargée, bon retour !'); }
    input(i, a) { if (a.t === 'c') this.click(i); else if (a.t === 'b') this.buy(i, a.k | 0); else if (a.t === 'load' && this.solo) this.load(i, a.s); }
    step(dt) {
      this.s.forEach((s, i) => {
        if (this.P[i].out) return; s.tk = Math.min(8, s.tk + dt * 14); s.st = Math.max(0, s.st - dt); const S = this.st(i); this.gain(i, (prod(S) + S.r * clic(S)) * dt * this.cfg.power);
        if (this.bot(i) && (s.bt -= dt) < 0) { s.bt = 1 / [3, 5, 7.5][this.cfg.bot] * U.rnd(0.7, 1.3); this.click(i); if (Math.random() < 0.12) { const o = UP.map((_, k) => k).filter((k) => s.m >= this.cost(i, UP[k]) && (UP[k].k !== 's' || Math.random() < 0.3)); if (o.length) this.buy(i, this.cfg.bot ? o[Math.max(0, o.length - U.int(1, 2))] : U.pick(o)); } }
      });
      if (this.solo) { this.info = 'Partie sans fin : copie ta sauvegarde avant de partir'; return; } const l = this.cfg.duration - this.t; this.info = `Objectif ${court(this.cfg.goal)} · ${Math.max(0, Math.ceil(l))} s`; if (l <= 0 || this.sc.some((x) => x >= this.cfg.goal)) this.finish();
    }
    view(i) { const s = this.s[i]; if (!s) return { m: 0, u: [], st: this.s.map((x) => (x.st > 0 ? 1 : 0)), r: 0, c: 1 }; const S = this.st(i); return { m: Math.floor(s.m), u: UP.map((u) => [this.niv(i, u.k), this.cost(i, u)]), st: this.s.map((x) => (x.st > 0 ? 1 : 0)), r: Math.round((prod(S) + S.r * clic(S)) * this.cfg.power * 10) / 10, c: Math.round(clic(S) * this.cfg.power * 10) / 10 }; }
  }
  GM.engine('boule', {
    create: (c, P) => new G(c, P), hud: 'left', perPlayer: true, cursor: 'pointer', score: court,
    keysT: 'Touche ton a boule le plus vite possible, puis achète dans la boutique',
    keys: 'Clic ou {F} sur ton a boule, [1] à [9] pour acheter',
    theme: { bg: '#ffd9ec', fg: '#5b2a5f', ac: '#ff6fae', panel: 'rgba(255,255,255,.82)', font: "'Baloo 2',sans-serif", gfont: 'Baloo+2:wght@500;800', rad: '26px' },
    client(C) {
      const solo = C.cfg.mode === 'solo'; let sq = 0, v = null, fl = [], t = 0;
      C.ui.innerHTML = C.me < 0 ? '' : `<div class="shop"><h4>Boutique · <b id="bM">0</b></h4><div class="rayon">${UP.map((u, k) => `<button type="button" data-k="${k}" ${u.ffa && (solo || !C.cfg.sabotage) ? 'hidden' : ''}><i>${u.i}</i><span><b>${u.n}</b><small>${u.d}</small></span><em></em></button>`).join('')}</div>${solo ? '<div class="sauv"><button type="button" id="bSave">Copier ma sauvegarde</button><form><input id="bCode" autocomplete="off" spellcheck="false" placeholder="Colle ton code ici" aria-label="Code de sauvegarde"><button type="submit">Reprendre</button></form></div>' : ''}</div>`;
      C.ui.querySelectorAll('.shop [data-k]').forEach((b) => (b.onclick = () => { C.send({ t: 'b', k: +b.dataset.k }); b.blur(); }));
      const code = () => coder([v.m, C.snap.sc[C.me], ...SAV.map((k) => v.u[UP.findIndex((u) => u.k === k)][0])]), $ = (i) => document.getElementById(i);
      if (solo && $('bSave')) {
        $('bSave').onclick = () => { if (!v) return; const s = code(), i = $('bCode'), vieux = () => { i.value = s; i.focus(); i.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* copie à la main */ } GM.Arcade.toast(ok ? 'Sauvegarde copiée' : 'Copie le code affiché dans la case'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s).then(() => GM.Arcade.toast('Sauvegarde copiée : colle-la où tu veux pour la garder')).catch(vieux); else vieux(); $('bSave').blur(); };
        C.ui.querySelector('.sauv form').onsubmit = (e) => { e.preventDefault(); const s = $('bCode').value.trim(); if (!s) return; if (!decoder(s)) { GM.Arcade.toast('Ce code n’est pas valable : vérifie qu’il est complet'); return; } C.send({ t: 'load', s }); $('bCode').value = ''; $('bCode').blur(); };
      }
      const go = () => { if (C.me < 0 || !v || v.st[C.me] || C.snap.cd || C.snap.ov) return; sq = 1; C.send({ t: 'c' }); C.sfx('pop'); fl.push([C.touch || C.mx ? C.mx : C.W / 2, C.my || C.H / 2, 0.8, `+${court(v.c)}`]); if (fl.length > 24) fl.shift(); };
      const arobase = (c, x, y, r, col, st, wob) => {
        c.save(); c.translate(x, y); c.fillStyle = 'rgba(91,42,95,.16)'; c.beginPath(); c.ellipse(0, r * 1.08, r * 0.8, r * 0.13, 0, 0, 7); c.fill(); c.rotate(Math.sin(t * 1.6) * 0.05 + (st ? Math.sin(t * 25) * 0.1 : 0)); c.scale(1 + wob * 0.06, 1 - wob * 0.04); c.font = `800 ${r * 2.35}px "Baloo 2",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; const Y = r * 0.03, e = Math.max(2, r * 0.05);
        c.fillStyle = U.shade(col, -0.45); for (let k = 5; k > 0; k--) c.fillText('@', k * e * 0.35, Y + k * e * 0.6); c.lineWidth = e * 2.2; c.strokeStyle = U.shade(col, -0.45); c.strokeText('@', 0, Y); const g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, U.shade(col, 0.65)); g.addColorStop(0.45, col); g.addColorStop(1, U.shade(col, -0.18)); c.fillStyle = st ? '#a9a2b3' : g; c.fillText('@', 0, Y); c.restore();
      };
      return {
        press: go, key(k, e) { if (k === 'F' && !e.repeat) go(); const m = /^(?:Digit|Numpad)([1-9])$/.exec(k); if (m) C.send({ t: 'b', k: m[1] - 1 }); },
        fx(e) { if (e.s === 'pick' && e.d === C.me) fl.push([C.W / 2, C.H / 2 - 120, 1.2, 'CHANCE ×8']); },
        draw(c, w, h, g, dt) {
          v = g; t += dt; sq *= Math.pow(0.0008, dt); const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ffd9ec'); gr.addColorStop(0.5, '#e2dcff'); gr.addColorStop(1, '#c9f2f0'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
          c.fillStyle = 'rgba(255,255,255,.55)'; c.textAlign = 'center'; for (let i = 0; i < 20; i++) { c.font = `800 ${20 + i % 5 * 12}px "Baloo 2",sans-serif`; c.fillText('@', (i * 173) % w, h - ((t * 26 + i * 97) % (h + 80)) + 40); }
          const S = C.snap.sc, big = (s) => (solo ? 0.35 + 0.65 * Math.min(1, Math.log10(1 + s) / 9) : 0.32 + 0.68 * Math.sqrt(Math.min(1, s / C.cfg.goal))), nar = w < 760, R = Math.min(w, h) * (nar ? 0.24 : 0.27), me = C.me >= 0 ? C.me : 0, cy = nar ? h * 0.3 : h * 0.46; arobase(c, w / 2, cy, R * big(S[me]) + 40 + sq * 8, C.P[me].color, g.st[me], sq * Math.sin(t * 30));
          const o = C.P.map((_, i) => i).filter((i) => i !== me && !C.P[i].out); o.forEach((i, k) => { const x = w / 2 + (k - (o.length - 1) / 2) * Math.min(120, w / (o.length + 1)), r = 12 + 30 * big(S[i]), y = nar ? h * 0.5 : h - 110; arobase(c, x, y, r, C.P[i].color, g.st[i], 0); c.fillStyle = '#5b2a5f'; c.font = '600 13px "Baloo 2",sans-serif'; c.textBaseline = 'alphabetic'; c.fillText(C.P[i].name, x, y + 58); });
          fl = fl.filter((f) => (f[2] -= dt) > 0); c.fillStyle = '#5b2a5f'; c.font = '800 28px "Baloo 2",sans-serif'; c.textAlign = 'center'; for (const f of fl) { c.globalAlpha = Math.min(1, f[2] * 2); c.fillText(f[3], f[0], f[1] - (0.8 - f[2]) * 70); } c.globalAlpha = 1;
          if (C.me >= 0) { const b = $('bM'), tx = `${court(g.m)} (+${court(g.r)}/s)`; if (b && b.textContent !== tx) b.textContent = tx; C.ui.querySelectorAll('.shop [data-k]').forEach((x, k) => { const [n, p] = g.u[k], mx = UP[k].max && n >= UP[k].max; x.classList.toggle('no', !!mx || g.m < p); const q = mx ? 'max' : `${court(p)}${n ? ` · niv. ${n}` : ''}`, em = x.querySelector('em'); if (em.textContent !== q) em.textContent = q; }); }
        },
      };
    },
  });
})();
