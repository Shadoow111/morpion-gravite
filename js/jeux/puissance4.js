/* Puissance 4 classique : des colonnes, un jeton par tour, quatre alignés pour gagner. Habillage : grille bleue sur une table de cuisine. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, TAILLES = { 7: [7, 6], 8: [8, 7], 9: [9, 7] }, LIGNES = {};
  /** Toutes les suites de quatre cases du plateau, bout à bout. */
  const lignes = (W, H) => LIGNES[W + 'x' + H] || (LIGNES[W + 'x' + H] = (() => {
    const l = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const X = x + a * 3, Y = y + b * 3; if (X < W && Y >= 0 && Y < H) for (let k = 0; k < 4; k++) l.push(x + a * k + (y + b * k) * W); } return Uint8Array.from(l);
  })());
  const bas = (b, x, W, H) => { for (let y = H - 1; y >= 0; y--) if (b[x + y * W] < 0) return y; return -1; };
  /** Le jeton posé en k aligne-t-il quatre ? Renvoie les cases alignées, ou null. */
  function gagne(b, k, W, H) {
    const w = b[k], x = k % W, y = k / W | 0;
    for (const [a, c] of [[1, 0], [0, 1], [1, 1], [1, -1]]) { const l = [k]; for (const s of [1, -1]) for (let n = 1; ; n++) { const X = x + a * n * s, Y = y + c * n * s; if (X < 0 || Y < 0 || X >= W || Y >= H || b[X + Y * W] !== w) break; l.push(X + Y * W); } if (l.length > 3) return l; }
    return null;
  }
  const VAL = [0, 1, 6, 30, 0];
  function note(b, w, W, H) { let v = 0; const L = lignes(W, H); for (let q = 0; q < L.length; q += 4) { let m = 0, a = 0; for (let n = q; n < q + 4; n++) { const p = b[L[n]]; if (p === w) m++; else if (p >= 0) a++; } if (!a) v += VAL[m]; else if (!m) v -= VAL[a]; } const c = W >> 1; for (let y = 0; y < H; y++) { const q = b[c + y * W]; if (q >= 0) v += q === w ? 3 : -3; } return v; }
  const ordre = (W) => Array.from({ length: W }, (_, x) => x).sort((p, q) => Math.abs(p - (W - 1) / 2) - Math.abs(q - (W - 1) / 2));
  /** Valeur de la position pour w, qui doit jouer. */
  function cherche(b, w, d, a, z, W, H, O) {
    let libre = false;
    for (const x of O) {
      const y = bas(b, x, W, H); if (y < 0) continue; libre = true; const k = x + y * W; b[k] = w;
      const v = gagne(b, k, W, H) ? 10000 + d : d <= 1 ? note(b, w, W, H) : -cherche(b, 1 - w, d - 1, -z, -a, W, H, O); b[k] = -1;
      if (v > a) a = v; if (a >= z) return a;
    }
    return libre ? a : 0;
  }
  class G extends GM.Base {
    constructor(c, P) { super(c, P); [this.W, this.H] = TAILLES[c.taille] || TAILLES[7]; this.b = Array(this.W * this.H).fill(-1); this.lm = -1; this.gg = []; this.turn = U.int(0, 1); this.say(`${P[this.turn].name} commence`); this.neuf(); }
    /** Nouvelle grille en pleine partie : les jetons restent posés, au centre et sur le fond. */
    live(k, v) {
      if (k !== 'taille') return false; const [W, H] = TAILLES[v] || TAILLES[7], w = this.W, h = this.H; if (W === w && H === h) return true;
      const pl = []; this.b.forEach((q, n) => { if (q >= 0) pl.push([n % w, n / w | 0, q]); }); let d = Math.floor((W - w) / 2);
      if (pl.length) { const X = pl.map((p) => p[0]); d = U.clamp(d, -Math.min(...X), W - 1 - Math.max(...X)); if (Math.min(...X) + d < 0 || Math.max(...X) + d >= W || pl.some((p) => p[1] + H - h < 0) || pl.length === W * H) return this.tropPetit(); }
      const lieu = (n) => (n < 0 ? -1 : n % w + d + ((n / w | 0) + H - h) * W); this.W = W; this.H = H; this.b = Array(W * H).fill(-1); for (const [x, y, q] of pl) this.b[x + d + (y + H - h) * W] = q; this.lm = lieu(this.lm); this.say(`La grille passe à ${W} × ${H}`); return true;
    }
    neuf() { this.tm = this.cfg.turnTime; this.bt = U.rnd(0.7, 1.4); }
    libres() { return Array.from({ length: this.W }, (_, x) => x).filter((x) => this.b[x] < 0); }
    joue(x) {
      const y = Number.isInteger(x) && x >= 0 && x < this.W ? bas(this.b, x, this.W, this.H) : -1; if (y < 0 || this.over) return; const k = x + y * this.W, i = this.turn; this.b[k] = i; this.lm = k; this.ev('tock');
      const l = gagne(this.b, k, this.W, this.H); if (l) { this.gg = l; this.sc[i] = 1; return this.finish(); } if (!this.libres().length) return this.finish('Égalité : la grille est pleine'); this.turn = 1 - i; this.neuf();
    }
    input(i, a) { if (a.t === 'p' && i === this.turn) this.joue(a.x); }
    step(dt) {
      this.tm -= dt; this.info = `${Math.max(0, Math.ceil(this.tm))} s`; if (this.tm <= 0) return this.joue(U.pick(this.libres())); if (!this.bot(this.turn) || (this.bt -= dt) > 0) return;
      const lv = this.cfg.bot, w = this.turn, { W, H } = this, b = Int8Array.from(this.b), O = ordre(W), d = [1, 3, W > 7 ? 4 : 5][lv], flou = [45, 9, 1][lv]; let m = -1, bv = -1e9;
      for (const x of O) { const y = bas(b, x, W, H); if (y < 0) continue; const k = x + y * W; b[k] = w; const v = (gagne(b, k, W, H) ? 20000 : -cherche(b, 1 - w, d, -1e9, flou - bv, W, H, O)) + U.rnd(0, flou); b[k] = -1; if (v > bv) { bv = v; m = x; } }
      this.joue(m);
    }
    view() { return { w: this.W, b: this.b.map((q) => q + 1).join(''), l: this.lm, g: this.gg }; }
  }
  GM.engine('puissance4', {
    create: (c, P) => new G(c, P), nocount: true, fixedOrder: true, noscore: true, draw: true, hud: 'right', cursor: 'pointer', hz: 8,
    keys: 'Choisis une colonne pour y lâcher ton jeton. Quatre jetons alignés (ligne, colonne ou diagonale) font gagner',
    theme: { bg: '#f1dfc0', fg: '#2a2140', ac: '#1f55c9', panel: 'rgba(255,250,240,.95)', font: "'Fredoka',sans-serif", gfont: 'Fredoka:wght@600', rad: '16px' },
    client(C) {
      const S = 100, ch = new Map(); let v = null, avant = null, vise = -1, t = 0;
      const col = (x) => { const k = Math.floor(x / S); return v && k >= 0 && k < v.w && v.b[k] === '0' ? k : -1; }, moi = () => C.snap && C.snap.tu === C.me && !C.snap.ov;
      const teinte = (i) => (i && C.P[1].color === C.P[0].color ? U.shade(C.P[1].color, 0.55) : C.P[i].color);
      /** Jeton : un anneau pour le premier joueur, une étoile pour le second, en plus de la couleur. */
      const jeton = (c, x, y, i) => {
        c.fillStyle = teinte(i); U.circ(c, x, y, 43); c.fill(); c.strokeStyle = 'rgba(20,15,40,.35)'; c.lineWidth = 5; U.circ(c, x, y, 40); c.stroke(); c.strokeStyle = c.fillStyle = 'rgba(255,255,255,.6)';
        if (i) { c.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 9 : 20, a = k * Math.PI / 5 - Math.PI / 2; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.fill(); } else { c.lineWidth = 7; U.circ(c, x, y, 19); c.stroke(); }
      };
      return {
        press(x) { if (!moi()) return; const k = col(x); if (k >= 0) C.send({ t: 'p', x: k }); },
        moved(x) { vise = C.touch ? -1 : col(x); },
        draw(c, w, h, g, dt) {
          v = g; t += dt; const W = g.w, H = g.b.length / W; c.fillStyle = '#f1dfc0'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(214,170,110,.28)'; for (let x = 0; x < w; x += 80) c.fillRect(x, 0, 40, h); for (let y = 0; y < h; y += 80) c.fillRect(0, y, w, 40);
          C.fit(c, W * S + 60, H * S + 150); c.translate(30, 105); C.cam.x += 30 * C.cam.s; C.cam.y += 105 * C.cam.s;
          if (avant !== null && avant.length !== g.b.length) ch.clear(); // grille agrandie : les jetons sont déjà en place
          if (avant !== null && avant.length === g.b.length) for (let k = 0; k < g.b.length; k++) if (g.b[k] !== '0' && avant[k] === '0') ch.set(k, { y: -0.9, v: 0 }); avant = g.b; // un jeton neuf tombe depuis le haut
          c.fillStyle = 'rgba(60,35,10,.22)'; U.rr(c, -14, 6, W * S + 40, H * S + 34, 34); c.fill(); c.fillStyle = '#12337d'; U.rr(c, -12, -8, W * S + 24, H * S + 24, 30); c.fill(); c.fillStyle = '#f1dfc0'; for (let k = 0; k < g.b.length; k++) { U.circ(c, (k % W + 0.5) * S, ((k / W | 0) + 0.5) * S, 41); c.fill(); }
          c.save(); c.beginPath(); c.rect(-12, -105, W * S + 24, H * S + 113); c.clip();
          for (let k = 0; k < g.b.length; k++) { if (g.b[k] === '0') continue; const Y = k / W | 0, a = ch.get(k); let y = Y; if (a) { a.v += 34 * dt; a.y += a.v * dt; if (a.y >= Y) { a.y = Y; a.v *= -0.28; if (Math.abs(a.v) < 1.2) ch.delete(k); } y = a.y; } jeton(c, (k % W + 0.5) * S, (y + 0.5) * S, g.b[k] - 1); }
          c.restore();
          const pl = new Path2D(); pl.roundRect ? pl.roundRect(-12, -8, W * S + 24, H * S + 24, 30) : pl.rect(-12, -8, W * S + 24, H * S + 24); for (let k = 0; k < g.b.length; k++) { const x = (k % W + 0.5) * S, y = ((k / W | 0) + 0.5) * S; pl.moveTo(x + 39, y); pl.arc(x, y, 39, 0, 6.2832); } // la grille, percée, passe devant les jetons
          c.fillStyle = '#1f55c9'; c.fill(pl, 'evenodd'); c.strokeStyle = '#163f9c'; c.lineWidth = 4; for (let k = 0; k < g.b.length; k++) { U.circ(c, (k % W + 0.5) * S, ((k / W | 0) + 0.5) * S, 41); c.stroke(); }
          if (g.g.length && !ch.size) { c.strokeStyle = '#fff'; c.lineWidth = 9 + Math.sin(t * 7) * 3; for (const k of g.g) { U.circ(c, (k % W + 0.5) * S, ((k / W | 0) + 0.5) * S, 41); c.stroke(); } } else if (g.l >= 0) { c.strokeStyle = '#ffe08a'; c.lineWidth = 6; U.circ(c, (g.l % W + 0.5) * S, ((g.l / W | 0) + 0.5) * S, 41); c.stroke(); }
          if (moi()) { if (vise >= 0 && g.b[vise] === '0') { c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(vise * S, -8, S, H * S + 24); jeton(c, (vise + 0.5) * S, -52, C.me); } else { c.fillStyle = teinte(C.me); for (let x = 0; x < W; x++) if (g.b[x] === '0') { const X = (x + 0.5) * S, y = -34 + Math.sin(t * 4) * 5; c.beginPath(); c.moveTo(X - 15, y - 15); c.lineTo(X + 15, y - 15); c.lineTo(X, y + 8); c.fill(); } } }
        },
      };
    },
  });
})();
