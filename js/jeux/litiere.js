/* Combien d'Ulya ? (jeu caché) : de gros chats noirs entrent et sortent de la litière, il faut savoir combien il en reste.
   Le compte ne quitte jamais l'hôte avant la révélation. Habillage : couloir carrelé, porte en bois. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, W = 1000, H = 600, PX = 500, MAX = 15, CHOIX = 20;
  const NOIR = '#17151d', POIL = '#2b2834', RYTHME = { lent: 0.75, normal: 1, rapide: 1.4 };
  /** Trajet d'un chat : u va de 0 (bord de l'écran) à 1 (derrière la porte). z : taille. */
  function place(k) {
    const u = k.d > 0 ? k.u : 1 - k.u, q = U.clamp((u - 0.78) / 0.22, 0, 1), m = Math.min(1, u / 0.78);
    return { x: PX + k.s * (660 * (1 - m) + 34 * (1 - q) * m), y: 505 + k.l * (1 - q) - q * 62, z: 1 - q * 0.5 };
  }
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.no = 0; this.id = 0; this.manche(); }
    manche() {
      this.no++; this.ph = 'voir'; this.tm = this.cfg.duree; this.n = 0; this.k = []; this.next = 0.6; this.rep = this.P.map(() => null); this.gain = this.P.map(() => 0); this.vu = 0;
      this.vit = RYTHME[this.cfg.vit] * (1 + 0.14 * Math.min(6, this.no - 1));
    }
    chat() {
      // surtout des entrées au début, puis de vrais allers-retours
      const sort = this.n > 0 && (this.n >= MAX || Math.random() < (this.n < 3 ? 0.25 : 0.46)); this.n += sort ? -1 : 1;
      this.k.push({ i: ++this.id, d: sort ? -1 : 1, s: Math.random() < 0.5 ? -1 : 1, u: 0, l: U.rnd(-14, 40), v: this.vit * U.rnd(0.38, 0.52) }); if (Math.random() < 0.22) this.ev('miaou');
    }
    input(i, a) { if (a.t === 'n' && this.ph === 'rep' && Number.isInteger(a.v) && a.v >= 0 && a.v <= CHOIX) this.rep[i] = a.v; }
    step(dt) {
      this.tm -= dt; const M = `Manche ${this.no}/${this.cfg.rounds}`;
      if (this.ph === 'voir') {
        for (const k of this.k) k.u += k.v * dt; this.k = this.k.filter((k) => k.u < 1);
        this.next -= dt;
        if (this.tm > 0 && this.next <= 0) { this.chat(); this.next = Math.random() < 0.12 + 0.06 * this.no ? 0.28 : U.rnd(0.7, 1.7) / this.vit; }
        this.info = `${M} · compte les Ulya`;
        if (this.tm <= 0 && !this.k.length) { this.ph = 'rep'; this.tm = this.cfg.think; this.ev('message'); this.bots = this.P.map((p, i) => (this.bot(i) ? { at: this.cfg.think - U.rnd(1.2, Math.min(7, this.cfg.think - 1)), e: Math.random() < [0.75, 0.5, 0.2][this.cfg.bot] ? U.pick([-1, 1]) * U.int(1, [3, 2, 1][this.cfg.bot]) : 0 } : null)); }
      } else if (this.ph === 'rep') {
        this.bots.forEach((b, i) => { if (b && this.rep[i] === null && this.tm < b.at) this.rep[i] = U.clamp(this.n + b.e, 0, CHOIX); });
        // tout le monde a répondu : deux secondes pour se raviser
        if (this.tm > 2 && this.active().every((i) => this.rep[i] !== null)) this.tm = 2;
        this.info = `${M} · ${Math.max(0, Math.ceil(this.tm))} s`;
        if (this.tm <= 0) { this.ph = 'fin'; this.tm = 0; this.pas = Math.min(0.55, 5 / Math.max(1, this.n)); }
      } else if (this.ph === 'blague') { this.info = ''; if (this.tm <= 0) this.finish();
      } else { // la porte s'ouvre : les chats sont comptés un par un
        const e = -this.tm, k = U.clamp(Math.floor((e - 1) / this.pas), 0, this.n); if (k > this.vu) { this.vu = k; this.ev('pop'); }
        const f = 1.6 + this.n * this.pas; this.info = M;
        if (e >= f && !this.total) { this.total = true; let bien = false; for (const i of this.active()) { const r = this.rep[i]; if (r === null) continue; const d = Math.abs(r - this.n); this.gain[i] = d ? (d === 1 ? 1 : 0) : 3; this.sc[i] += this.gain[i]; if (!d) bien = true; } this.ev(bien ? 'pick' : 'bad'); }
        if (e >= f + 5) { this.total = false; if (this.no >= this.cfg.rounds) { this.ph = 'blague'; this.tm = 6; this.ev('miaou'); } else this.manche(); }
      }
    }
    view(i) {
      const v = { ph: this.ph, no: this.no, k: this.k.map((k) => { const p = place(k); return { i: k.i, x: U.r1(p.x), y: U.r1(p.y), z: U.r2(p.z), f: -k.s * k.d }; }) };
      if (this.ph === 'rep') { v.ok = this.rep.map((r) => (r === null ? 0 : 1)); v.moi = i >= 0 ? this.rep[i] : null; }
      if (this.ph === 'fin') { v.vu = this.vu; if (this.total || this.over) { v.n = this.n; v.r = this.rep; v.g = this.gain; } }
      return v;
    }
  }

  /** Une Ulya : gros chat noir, pattes au point (0, 0), tournée vers la droite si f = 1. */
  function ulya(c, x, y, z, f, t, marche) {
    c.save(); c.translate(x, y); c.scale(z * f, z); c.lineCap = 'round';
    const b = marche ? Math.abs(Math.sin(t * 9)) * 4 : Math.sin(t * 2) * 1.5;
    c.fillStyle = 'rgba(40,30,30,.2)'; c.beginPath(); c.ellipse(0, 2, 84, 9, 0, 0, 7); c.fill();
    c.strokeStyle = NOIR; c.lineWidth = 17; c.beginPath(); c.moveTo(-66, -52 - b); c.quadraticCurveTo(-112, -62, -100 + Math.sin(t * 4) * 9, -116 + Math.cos(t * 4) * 5); c.stroke();
    c.lineWidth = 19; for (const [k, p] of [[-46, 0], [-22, 3.1], [24, 1.6], [46, 4.7]]) { const s = marche ? Math.sin(t * 9 + p) * 9 : 0; c.beginPath(); c.moveTo(k, -26); c.lineTo(k + s, -9); c.stroke(); }
    c.fillStyle = NOIR; c.beginPath(); c.ellipse(-6, -56 - b, 76, 44, 0, 0, 7); c.fill(); c.fillStyle = POIL; c.beginPath(); c.ellipse(-14, -78 - b, 48, 15, -0.08, 0, 7); c.fill();
    c.translate(60, -92 - b); c.fillStyle = NOIR; c.beginPath(); c.moveTo(-35, -8); c.lineTo(-31, -50); c.lineTo(-4, -27); c.lineTo(8, -27); c.lineTo(33, -50); c.lineTo(37, -8); c.fill(); c.beginPath(); c.ellipse(1, 0, 40, 33, 0, 0, 7); c.fill();
    c.fillStyle = '#8c5a6b'; c.beginPath(); c.moveTo(-27, -28); c.lineTo(-26, -41); c.lineTo(-15, -30); c.moveTo(29, -28); c.lineTo(28, -41); c.lineTo(17, -30); c.fill();
    const cl = (t * 0.37 + x * 0.001) % 1 < 0.035 ? 0.12 : 1; c.fillStyle = '#ffd84a'; for (const e of [-13, 19]) { c.beginPath(); c.ellipse(e, -4, 10, 11 * cl, 0, 0, 7); c.fill(); } c.fillStyle = NOIR; for (const e of [-11, 21]) { c.beginPath(); c.ellipse(e, -4, 3.2, 9 * cl, 0, 0, 7); c.fill(); }
    c.fillStyle = '#e58ca0'; c.beginPath(); c.moveTo(-1, 9); c.lineTo(9, 9); c.lineTo(4, 15); c.fill(); c.strokeStyle = '#8d8798'; c.lineWidth = 1.8; c.beginPath(); for (const s of [-1, 1]) for (const d of [-3, 4]) { c.moveTo(4 + s * 15, 13 + d * 0.4); c.lineTo(4 + s * 46, 11 + d * 2.4); } c.stroke();
    c.restore();
  }
  const couloir = () => U.bake(W, H, (c) => {
    c.fillStyle = '#a9d5cb'; c.fillRect(0, 0, W, 452); c.fillStyle = '#e9f3ec'; c.fillRect(0, 230, W, 222); c.strokeStyle = '#c3ddd2'; c.lineWidth = 3; c.beginPath(); for (let x = 0; x <= W; x += 74) { c.moveTo(x, 230); c.lineTo(x, 452); } for (let y = 304; y < 452; y += 74) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke(); c.fillStyle = '#4f8f83'; c.fillRect(0, 222, W, 12);
    c.fillStyle = '#d8a56d'; c.fillRect(0, 452, W, 148); c.strokeStyle = '#b98350'; c.beginPath(); for (let y = 482; y < H; y += 38) { c.moveTo(0, y); c.lineTo(W, y); } for (let k = 0; k < 14; k++) { const y = 452 + (k % 4) * 38 - (k % 4 ? 8 : 0); c.moveTo(k * 78 + 20, y); c.lineTo(k * 78 + 20, y + 34); } c.stroke(); c.fillStyle = '#fff8ea'; c.fillRect(0, 440, W, 14);
    // cadres au mur : une croquette et un poisson
    for (const [x, k] of [[150, 0], [765, 1]]) { c.fillStyle = '#7a4a2b'; c.fillRect(x, 70, 104, 100); c.fillStyle = '#fff3d6'; c.fillRect(x + 9, 79, 86, 82); c.fillStyle = k ? '#ef8354' : '#5b8fd6'; c.beginPath(); c.ellipse(x + 47, 120, 25, 14, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(x + 66, 120); c.lineTo(x + 86, 106); c.lineTo(x + 86, 134); c.fill(); c.fillStyle = '#fff'; U.circ(c, x + 34, 117, 4); c.fill(); }
  });
  /** Porte : o = 0 fermée, 1 grande ouverte. */
  function trou(c) { c.fillStyle = '#7a4a2b'; c.fillRect(392, 162, 216, 292); const d = c.createLinearGradient(0, 180, 0, 454); d.addColorStop(0, '#c98f3c'); d.addColorStop(1, '#ffe2a0'); c.fillStyle = d; c.fillRect(410, 180, 180, 274); }
  function battant(c, o) {
    const l = 180 * (1 - o * 0.86), s = o * 16; c.fillStyle = '#b06c3c'; c.beginPath(); c.moveTo(410, 180); c.lineTo(410 + l, 180 - s); c.lineTo(410 + l, 454 + s); c.lineTo(410, 454); c.fill(); c.strokeStyle = '#7a4a2b'; c.lineWidth = 4; c.stroke();
    c.strokeRect(410 + l * 0.15, 204, l * 0.7, 92); c.strokeRect(410 + l * 0.15, 322, l * 0.7, 100); c.fillStyle = '#ffd166'; U.circ(c, 410 + l * 0.9, 312, 8 * (1 - o * 0.6)); c.fill();
  }
  function pancarte(c) { c.fillStyle = '#23303a'; U.rr(c, 402, 104, 196, 46, 10); c.fill(); c.fillStyle = '#ffe9a8'; c.font = '700 27px Fredoka,sans-serif'; c.textAlign = 'center'; c.fillText('LITIÈRE', PX, 136); }
  /** La pièce derrière la porte : le grand bac, et les chats déjà comptés. */
  function litiere(c, g, t, pop) {
    c.fillStyle = '#f0c987'; c.fillRect(0, 0, W, H); c.fillStyle = '#e3b56d'; for (let x = 0; x < W; x += 100) c.fillRect(x, 0, 50, 330); c.fillStyle = '#b98350'; c.fillRect(0, 330, W, 270);
    c.fillStyle = '#2f6f8f'; U.rr(c, 40, 260, 920, 310, 34); c.fill(); c.fillStyle = '#efe6d2'; U.rr(c, 64, 282, 872, 250, 22); c.fill(); c.fillStyle = '#cfc2a4'; for (let k = 0; k < 130; k++) { U.circ(c, 80 + (k * 197) % 840, 296 + (k * 83) % 222, 2 + (k % 3)); c.fill(); }
    const n = g.vu; for (let k = 0; k < n; k++) { const r = Math.floor(k / 5), q = k % 5, p = Math.min(1, (t - pop[k]) * 5 || 0), z = 0.92 * (p < 1 ? p * (1.5 - p * 0.5) : 1); ulya(c, 140 + q * 175 + (r % 2) * 26, 372 + r * 76, Math.max(0.05, z), k % 2 ? -1 : 1, t + k * 1.7, false); }
    c.fillStyle = '#3b86a8'; U.rr(c, 40, 534, 920, 42, 18); c.fill();
    c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = '#23303a'; c.lineWidth = 14; c.fillStyle = g.n !== undefined ? '#ffd84a' : '#fff'; c.font = '700 116px Fredoka,sans-serif'; c.strokeText(n, PX, 128); c.fillText(n, PX, 128); if (g.n !== undefined) { c.font = '700 38px Fredoka,sans-serif'; c.lineWidth = 9; const s = `Ulya dans la litière`; c.strokeText(s, PX, 182); c.fillText(s, PX, 182); }
  }
  /** Le mot de la fin, avant le classement. */
  function blague(c, fond, t) {
    c.drawImage(fond, 0, 0); trou(c); battant(c, 0); pancarte(c); ulya(c, 520, 575, 2.3, 1, t, false);
    c.strokeStyle = '#7fae3a'; c.lineWidth = 9; c.lineCap = 'round'; for (let k = 0; k < 3; k++) { c.globalAlpha = 0.55 + 0.35 * Math.sin(t * 3 + k * 2); c.beginPath(); for (let q = 0; q <= 12; q++) c.lineTo(120 + k * 58 + Math.sin(q * 0.9 + t * 4 + k) * 13, 500 - q * 13); c.stroke(); } c.globalAlpha = 1;
    for (let k = 0; k < 4; k++) { const x = 215 + Math.cos(t * (2.3 + k * 0.4) + k * 1.7) * (70 + k * 14), y = 400 + Math.sin(t * (3.1 + k * 0.3) + k) * 62; c.fillStyle = 'rgba(255,255,255,.8)'; U.circ(c, x - 5, y - 6, 5); c.fill(); U.circ(c, x + 5, y - 6, 5); c.fill(); c.fillStyle = '#23303a'; U.circ(c, x, y, 6); c.fill(); }
    c.fillStyle = '#fff'; c.strokeStyle = '#23303a'; c.lineWidth = 6; c.lineJoin = 'round'; U.rr(c, 90, 34, 820, 168, 30); c.fill(); c.stroke(); c.beginPath(); c.moveTo(690, 199); c.lineTo(700, 246); c.lineTo(750, 199); c.fill(); c.beginPath(); c.moveTo(690, 202); c.lineTo(700, 246); c.lineTo(750, 202); c.stroke();
    c.fillStyle = '#23303a'; c.textAlign = 'center'; c.font = '500 34px Fredoka,sans-serif'; c.fillText('Au fait, si ça sent aussi fort…', PX, 98); c.font = '700 42px Fredoka,sans-serif'; c.fillText('c’est qu’Ulya ne se lave jamais le trdc !', PX, 158);
  }

  GM.engine('litiere', {
    create: (c, P) => new G(c, P), lerp: ['k'], jump: 200, hud: 'top', perPlayer: true, rejeu: false, score: (s) => `${s} pt${s > 1 ? 's' : ''}`,
    keys: 'Compte les chats qui entrent et qui sortent, puis clique sur le nombre d’Ulya restantes',
    theme: { bg: '#23303a', fg: '#fff6e0', ac: '#ffd84a', panel: 'rgba(20,28,35,.92)', font: 'Fredoka,sans-serif', gfont: 'Fredoka:wght@500;700', rad: '14px' },
    client(C) {
      let fond = null, t = 0, o = 0, sig = '', pop = [], no = 0;
      return { draw(c, w, h, g, dt) {
        t += dt; if (!fond) fond = couloir(); if (no !== g.no) { no = g.no; pop = []; } while (g.vu > pop.length) pop.push(t);
        c.fillStyle = '#23303a'; c.fillRect(0, 0, w, h); C.fit(c, W, H); U.rr(c, 0, 0, W, H, 18); c.clip();
        const but = g.ph === 'fin' ? 1 : g.k.some((k) => k.z < 0.99 || Math.abs(k.x - PX) < 150) ? 1 : 0; o += (but - o) * (1 - Math.exp(-9 * dt));
        if (g.ph === 'blague') blague(c, fond, t);
        else if (g.ph === 'fin' && (g.vu || o > 0.97)) litiere(c, g, t, pop);
        else {
          c.drawImage(fond, 0, 0); trou(c); const l = g.k.slice().sort((a, b) => a.y - b.y);
          // dans l'encadrement, un chat ne dépasse pas de la porte
          c.save(); c.beginPath(); c.rect(410, 180, 180, 420); c.clip(); for (const k of l) if (k.z < 0.75) { c.globalAlpha = U.clamp((k.z - 0.5) * 8, 0, 1); ulya(c, k.x, k.y, k.z * 1.3, k.f, t + k.i, true); } c.restore();
          battant(c, o); pancarte(c); for (const k of l) if (k.z >= 0.75) ulya(c, k.x, k.y, k.z * 1.3, k.f, t + k.i, true);
        }
        const tps = C.ui.querySelector('.lit-t'); if (tps) tps.textContent = C.snap.inf;
        const s = JSON.stringify([g.ph, g.no, g.moi, g.ok, g.r, C.snap.out]); if (s === sig) return; sig = s;
        const joue = C.me >= 0 && !C.snap.out[C.me];
        if (g.ph === 'rep') {
          C.ui.innerHTML = `<div class="lit"><h3>Combien d’Ulya dans la litière ?</h3><div class="lit-t">${U.esc(C.snap.inf)}</div>${joue ? `<div class="lit-n">${Array.from({ length: CHOIX + 1 }, (_, n) => `<button type="button" data-n="${n}" class="${g.moi === n ? 'on' : ''}" aria-pressed="${g.moi === n}">${n}</button>`).join('')}</div>` : ''}<p>${g.ok.filter((x, i) => x && !C.snap.out[i]).length}/${C.snap.out.filter((x) => !x).length} réponses${joue && g.moi !== null ? ' · tu peux encore changer' : ''}</p></div>`;
          C.ui.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => C.send({ t: 'n', v: +b.dataset.n })));
        } else if (g.r) C.ui.innerHTML = `<div class="lit lit-r">${g.r.map((r, i) => [r, i]).filter(([, i]) => !C.snap.out[i]).sort((a, b) => g.g[b[1]] - g.g[a[1]]).map(([r, i]) => `<span class="${g.g[i] === 3 ? 'ok' : ''}" style="--c:${C.P[i].color}">${U.esc(C.name(i))} <b>${r === null ? '—' : r}</b>${g.g[i] ? ` <i>+${g.g[i]}</i>` : ''}</span>`).join('')}</div>`;
        else C.ui.innerHTML = '';
      } };
    },
  });
})();
