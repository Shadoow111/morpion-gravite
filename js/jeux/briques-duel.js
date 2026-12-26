/* Tetris, mode Duel : un puits chacun, les mêmes pièces dans le même ordre pour tous. Les lignes complétées annulent l'attaque reçue, puis partent chez un adversaire.
   Le moteur « briques » (js/jeux/briques.js) crée cette partie quand le mode est « puits ». */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, K = GM.K, C = 10, R = 22, CACHE = 2, GRIS = 8; // CACHE : rangées au-dessus du bord, où naissent les pièces
  /* Les sept pièces dans leur carré de rotation : [côté, cases]. */
  const P7 = [[4, [[0, 1], [1, 1], [2, 1], [3, 1]]], [2, [[0, 0], [1, 0], [0, 1], [1, 1]]], [3, [[1, 0], [0, 1], [1, 1], [2, 1]]], [3, [[1, 0], [2, 0], [0, 1], [1, 1]]], [3, [[0, 0], [1, 0], [1, 1], [2, 1]]], [3, [[0, 0], [0, 1], [1, 1], [2, 1]]], [3, [[2, 0], [0, 1], [1, 1], [2, 1]]]];
  const ROT = P7.map(([n, c]) => { const l = [c]; for (let k = 0; k < 3; k++) l.push(l[k].map(([x, y]) => [n - 1 - y, x])); return l; });
  const COL = ['', '#4fd1e8', '#ffc53d', '#b07cf0', '#4cc38a', '#ff5d5d', '#4f8dff', '#ff914d', '#8a8f98'], ECART = [[0, 0], [-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1], [-2, 0], [2, 0], [0, -2]];
  const ENVOI = [0, 1, 2, 3, 5], PTS = [0, 100, 300, 500, 800], SUBITE = 240; // SUBITE : secondes avant la mort subite
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.sac = []; this.sub = 0; this.j = P.map(() => ({ g: Array.from({ length: R }, () => Array(C).fill(0)), k: 0, h: -1, hu: 0, at: [], co: 0, ln: 0, dir: 0, das: 0 })); this.j.forEach((j, i) => this.neuve(i)); }
    get niv() { return 1 + Math.floor(this.t / 25); }
    piece(k) { while (this.sac.length <= k) this.sac.push(...U.shuffle([0, 1, 2, 3, 4, 5, 6])); return this.sac[k]; }
    libre(j, c, r, x, y) { return ROT[c][r].every(([a, b]) => { const X = x + a, Y = y + b; return X >= 0 && X < C && Y < R && (Y < 0 || !j.g[Y][X]); }); }
    neuve(i, c) {
      const j = this.j[i]; if (c === undefined) { c = this.piece(j.k++); j.hu = 0; } Object.assign(j, { c, r: 0, x: Math.floor((C - P7[c][0]) / 2), y: 0, ac: 0, sol: 0, nb: 0, plan: null, bt: 0 });
      if (!this.libre(j, c, 0, j.x, 0)) this.elimine(i);
    }
    elimine(i) { this.P[i].out = true; this.ev('bad'); this.say(`${this.P[i].name} déborde : éliminé !`); if (this.active().length < 2) this.finish(); }
    bouge(j, d) { if (!this.libre(j, j.c, j.r, j.x + d, j.y)) return false; j.x += d; this.repousse(j); return true; }
    /** Bouger une pièce posée retarde un peu son blocage, pas indéfiniment. */
    repousse(j) { if (j.sol > 0 && j.nb < 12) { j.sol = 0; j.nb++; } }
    tourne(j) { const r = (j.r + 1) % 4; for (const [a, b] of ECART) if (this.libre(j, j.c, r, j.x + a, j.y + b)) { j.r = r; j.x += a; j.y += b; this.repousse(j); return true; } return false; }
    reserve(i) { const j = this.j[i]; if (!this.cfg.reserve || j.hu) return; const h = j.h; j.h = j.c; if (h < 0) this.neuve(i); else this.neuve(i, h); j.hu = 1; }
    lache(i) { const j = this.j[i]; while (this.libre(j, j.c, j.r, j.x, j.y + 1)) j.y++; this.pose(i); }
    input(i, a) { const j = this.j[i]; if (this.P[i].out) return; if (a.t === 'm') this.bouge(j, a.d < 0 ? -1 : 1); else if (a.t === 'r') { if (this.tourne(j)) this.ev('tick'); } else if (a.t === 'x') this.lache(i); else if (a.t === 'h') this.reserve(i); }
    pose(i) {
      const j = this.j[i]; for (const [a, b] of ROT[j.c][j.r]) if (j.y + b >= 0) j.g[j.y + b][j.x + a] = j.c + 1; if (this.P[i].type !== 'bot') this.ev('tock');
      const reste = j.g.filter((l) => !l.every(Boolean)), n = R - reste.length; while (reste.length < R) reste.unshift(Array(C).fill(0)); j.g = reste;
      if (n) {
        j.co++; j.ln += n; this.sc[i] += PTS[n]; this.ev(n > 2 ? 'win' : 'pick', i, n); let q = Math.round((ENVOI[n] + Math.floor(j.co / 3)) * this.cfg.attaque);
        while (q > 0 && j.at.length) { const m = Math.min(q, j.at[0].n); q -= m; j.at[0].n -= m; if (!j.at[0].n) j.at.shift(); }
        const l = this.active().filter((o) => o !== i); if (q > 0 && l.length) this.j[U.pick(l)].at.push({ n: q, t: 1 });
      } else { j.co = 0; let max = 8; while (max > 0 && j.at.length && j.at[0].t <= 0) { const m = Math.min(max, j.at[0].n); max -= m; j.at[0].n -= m; if (!j.at[0].n) j.at.shift(); this.monte(i, m); } }
      if (!this.P[i].out) this.neuve(i);
    }
    /** n lignes grises poussent sous le puits de i, avec un trou commun. */
    monte(i, n) { const j = this.j[i], t = U.int(0, C - 1); let haut = false; for (let k = 0; k < n; k++) { if (j.g.shift().some(Boolean)) haut = true; j.g.push(Array.from({ length: C }, (_, x) => (x === t ? 0 : GRIS))); } this.ev('hit'); if (haut && !this.P[i].out) this.elimine(i); }
    step(dt) {
      const n = this.niv; this.info = this.t > SUBITE ? 'Mort subite : les puits montent !' : `Niveau ${n}`; if (this.t > SUBITE && (this.sub -= dt) <= 0) { if (!this.dit) { this.dit = 1; this.say('Mort subite !'); } this.sub = Math.max(1.5, 7 - (this.t - SUBITE) / 25); for (const i of this.active()) this.j[i].at.push({ n: 1, t: 0 }); }
      const v = Math.min(28, this.cfg.fallSpeed * Math.pow(1.2, n - 1));
      for (let i = 0; i < this.j.length; i++) {
        const j = this.j[i], p = this.P[i]; if (p.out) continue; if (this.over) return; for (const a of j.at) a.t -= dt; let vite = false;
        if (this.bot(i)) { vite = this.robot(i, dt); if (p.out || this.over) continue; } else {
          const d = (p.k & K.R ? 1 : 0) - (p.k & K.L ? 1 : 0); if (d !== j.dir) { j.dir = d; j.das = 0.18; } else if (d) { j.das -= dt; while (j.das <= 0) { j.das += 0.045; if (!this.bouge(j, d)) { j.das = 0.045; break; } } } vite = !!(p.k & K.D); // touche gardée enfoncée : la pièce file sur le côté
        }
        j.ac += dt * (vite ? Math.max(v, 22) : v); while (j.ac >= 1) { j.ac--; if (this.libre(j, j.c, j.r, j.x, j.y + 1)) j.y++; else j.ac = 0; }
        if (this.libre(j, j.c, j.r, j.x, j.y + 1)) j.sol = 0; else { j.sol += dt; if (j.sol > (vite ? 0.12 : 0.45)) this.pose(i); }
      }
    }
    /** Meilleure place d'une pièce c : hauteur, lignes, trous et bosses. */
    place(j, c, flou) {
      let best = null; const tours = c === 1 ? 1 : 4;
      for (let r = 0; r < tours; r++) for (let x = -2; x < C; x++) {
        if (!this.libre(j, c, r, x, 0)) continue; let y = 0; while (this.libre(j, c, r, x, y + 1)) y++; const g = j.g.map((l) => l.slice()); for (const [a, b] of ROT[c][r]) g[y + b][x + a] = 1;
        const L = g.filter((l) => !l.every(Boolean)), n = R - L.length, H = []; let trous = 0; for (let X = 0; X < C; X++) { let h = 0; for (let Y = 0; Y < L.length; Y++) if (L[Y][X]) { if (!h) h = L.length - Y; } else if (h) trous++; H.push(h); }
        let s = n * 0.76 - trous * 0.5 - H.reduce((a, h) => a + h, 0) * 0.51 + U.rnd(0, flou); for (let X = 1; X < C; X++) s -= Math.abs(H[X] - H[X - 1]) * 0.18; if (!best || s > best.s) best = { s, r, x };
      }
      return best;
    }
    /** Un geste à la fois, plus ou moins vite selon le niveau. Vrai s'il accélère la chute. */
    robot(i, dt) {
      const j = this.j[i], lv = this.cfg.bot; if (!j.plan) { const f = [3, 0.8, 0.02][lv]; j.plan = this.place(j, j.c, f) || { r: 0, x: j.x }; if (lv > 1 && this.cfg.reserve && !j.hu) { const q = this.place(j, j.h < 0 ? this.piece(j.k) : j.h, f); if (q && q.s > j.plan.s + 0.4) { this.reserve(i); return false; } } j.bt = [0.55, 0.3, 0.14][lv]; }
      j.bt -= dt; if (j.bt > 0) return false; j.bt = [0.22, 0.13, 0.075][lv]; const p = j.plan;
      if (j.r !== p.r) { if (!this.tourne(j)) p.r = j.r; } else if (j.x !== p.x) { if (!this.bouge(j, Math.sign(p.x - j.x))) p.x = j.x; } else if (lv) this.lache(i); else return true; return !lv && j.r === p.r && j.x === p.x;
    }
    drop() {}
    view() { return { duel: 1, w: this.j.map((j, i) => ({ g: j.g.map((l) => l.join('')).join(''), p: this.P[i].out ? 0 : [j.c, j.r, j.x, j.y], n: [0, 1, 2].map((q) => this.piece(j.k + q)), h: j.h, u: j.hu, a: j.at.reduce((a, q) => a + q.n, 0) })) }; }
  }
  const client = (Cx) => {
    const S = 30, LG = C * S, HT = (R - CACHE) * S, fl = new Map(); let t = 0; // fl : annonce « Triple ! » par joueur
    const brique = (c, x, y, col, a = 1) => { c.globalAlpha = a; c.fillStyle = U.shade(col, -0.45); c.fillRect(x, y, S, S); c.fillStyle = col; c.fillRect(x + 1.5, y + 1.5, S - 3, S / 2 - 2.5); c.fillRect(x + 1.5, y + S / 2 + 1, S / 2 - 3, S / 2 - 2.5); c.fillRect(x + S / 2 + 1, y + S / 2 + 1, S / 2 - 2.5, S / 2 - 2.5); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(x + 1.5, y + 1.5, S - 3, 3); c.globalAlpha = 1; };
    const F = "'Share Tech Mono',monospace", texte = (c, s, x, y, px, col) => { c.font = `700 ${px}px ${F}`; c.textAlign = 'center'; c.lineWidth = px / 4; c.lineJoin = 'round'; c.strokeStyle = '#0c2742'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); };
    /** Pièce seule dans une case de 90 × 70. */
    const vignette = (c, k, x, y, a) => { const l = ROT[k][0], n = Math.max(...l.map((q) => q[0])) + 1, h = k ? 2 : 1, z = 0.62; c.save(); c.translate(x + 45 - n * S * z / 2, y + 35 - h * S * z / 2); c.scale(z, z); for (const [i, j] of l) brique(c, i * S, (k ? j : 0) * S, COL[k + 1], a); c.restore(); };
    /** Puits du joueur i, coin haut gauche du bord en (x, y), à l'échelle z. */
    const puits = (c, w, i, x, y, z, grand) => {
      c.save(); c.translate(x, y); c.scale(z, z); c.fillStyle = 'rgba(10,30,54,.78)'; c.fillRect(0, 0, LG, HT); if (grand) { c.strokeStyle = 'rgba(200,225,255,.08)'; c.lineWidth = 1; c.beginPath(); for (let q = 1; q < C; q++) { c.moveTo(q * S, 0); c.lineTo(q * S, HT); } for (let q = 1; q < R - CACHE; q++) { c.moveTo(0, q * S); c.lineTo(LG, q * S); } c.stroke(); }
      const plein = (X, Y) => X < 0 || X >= C || Y >= R || (Y >= 0 && w.g[X + Y * C] !== '0'); for (let k = 0; k < w.g.length; k++) if (w.g[k] !== '0') brique(c, k % C * S, ((k / C | 0) - CACHE) * S, COL[w.g[k]]);
      if (w.p) { const [k, r, X, Y] = w.p, l = ROT[k][r]; let b = Y; if (grand) { while (!l.some(([a, q]) => plein(X + a, b + 1 + q))) b++; for (const [a, q] of l) brique(c, (X + a) * S, (b + q - CACHE) * S, COL[k + 1], 0.25); } for (const [a, q] of l) brique(c, (X + a) * S, (Y + q - CACHE) * S, COL[k + 1]); }
      c.strokeStyle = i === Cx.me ? '#ffb703' : '#eef6ff'; c.lineWidth = 3 / Math.sqrt(z); c.beginPath(); c.moveTo(-1.5, 0); c.lineTo(-1.5, HT + 1.5); c.lineTo(LG + 1.5, HT + 1.5); c.lineTo(LG + 1.5, 0); c.stroke();
      if (w.a) { const n = Math.min(w.a, R - CACHE); c.fillStyle = t * 4 % 1 < 0.7 ? '#ff4d4d' : '#ff9a9a'; c.fillRect(-13, HT - n * S, 9, n * S); }
      if (!w.p) { c.fillStyle = 'rgba(12,39,66,.72)'; c.fillRect(0, 0, LG, HT); texte(c, 'ÉLIMINÉ', LG / 2, HT / 2, 46, '#ff8a8a'); }
      const f = fl.get(i); if (f) texte(c, ['', '', 'Double', 'Triple !', 'TETRIS !'][f.n], LG / 2, HT * 0.35 - (1 - f.t) * 60, 48, '#ffb703'); c.restore();
      texte(c, Cx.name(i), x + LG * z / 2, y + HT * z + (grand ? 27 : 17), grand ? 22 : 14, Cx.P[i].color);
    };
    return {
      fx(e) { if (e.y > 1 && (e.s === 'win' || e.s === 'pick')) fl.set(e.x, { n: e.y, t: 1 }); },
      press() { Cx.send({ t: 'r' }); },
      key(k, e) { if (e.repeat) return k === 'L' || k === 'R'; const a = { L: { t: 'm', d: -1 }, R: { t: 'm', d: 1 }, U: { t: 'r' }, F: { t: 'x' }, E: { t: 'h' } }[k]; if (a) Cx.send(a); return !!a; },
      draw(c, w, h, g, dt) {
        t += dt; for (const [i, f] of fl) if ((f.t -= dt) <= 0) fl.delete(i);
        c.fillStyle = '#1f4e79'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(200,225,255,.1)'; c.lineWidth = 1; c.beginPath(); for (let x = 0; x < w; x += 24) { c.moveTo(x, 0); c.lineTo(x, h); } for (let y = 0; y < h; y += 24) { c.moveTo(0, y); c.lineTo(w, y); } c.stroke();
        const moi = Cx.me >= 0 ? Cx.me : 0, A = g.w.map((_, i) => i).filter((i) => i !== moi), n = A.length, serre = w < 760 || h < 500, haut = CACHE * S, HM = haut + HT + 36, W = g.w[moi], boite = (x, y, l, ht) => { c.fillStyle = 'rgba(10,30,54,.6)'; c.fillRect(x, y, 90, ht); c.strokeStyle = 'rgba(238,246,255,.55)'; c.lineWidth = 2; c.setLineDash([6, 4]); c.strokeRect(x, y, 90, ht); c.setLineDash([]); c.fillStyle = '#eef6ff'; c.font = `15px ${F}`; c.textAlign = 'center'; c.fillText(l, x + 45, y + 19); };
        const res = (x, y) => { if (!Cx.cfg.reserve) return; boite(x, y, 'Réserve', 95); if (W.h >= 0) vignette(c, W.h, x, y + 23, W.u ? 0.35 : 1); }, suite = (x, y) => { boite(x, y, 'Suivantes', 235); W.n.forEach((k, q) => vignette(c, k, x, y + 23 + q * 69)); };
        if (serre) { // téléphone : les adversaires en petit, empilés à gauche
          Cx.fit(c, 520, HM); const ht = HM / n, z = Math.min(0.29, (ht - 24) / (HT + haut)); A.forEach((i, q) => puits(c, g.w[i], i, 46 - LG * z / 2, q * ht + haut * z, z)); puits(c, W, moi, 114, haut, 1, true); suite(424, haut); res(424, haut + 250);
        } else {
          const rg = n > 2 ? 2 : 1, cl = Math.ceil(n / rg), z = n === 1 ? 0.92 : rg === 1 ? 0.7 : 0.44, pas = LG * z + 26; Cx.fit(c, 545 + cl * pas, HM); res(0, haut); puits(c, W, moi, 112, haut, 1, true); suite(422, haut);
          A.forEach((i, q) => puits(c, g.w[i], i, 545 + (q % cl) * pas, rg === 1 ? haut + HT * (1 - z) : haut * z + (q / cl | 0) * (HM / 2) + 6, z));
        }
      },
    };
  };
  GM.TetrisDuel = {
    create: (c, P) => new G(c, P), client,
    /** Ce que ce mode change dans la fiche du moteur « briques ». */
    fiche: { pads: 'UDLRFE', tlabel: { F: 'Lâcher', E: 'Réserve' }, keysT: null, pad: [30, 226, 68, 24], keys: '{L}/{R} : déplacer. {U} : tourner. {D} : accélérer. {F} : lâcher. {E} : réserve. Barre rouge : lignes qui arrivent chez toi' },
  };
})();
