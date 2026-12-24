/* Échecs : règles complètes (roque, prise en passant, promotion en dame, nulles). Habillage : affiche moderniste, aplats et pièces dessinées. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U;
  const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 }, KN = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]], DI = [[1, 1], [1, -1], [-1, 1], [-1, -1]], OR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const white = (p) => p !== '.' && p === p.toUpperCase();
  const init = () => ({ b: [...'rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR'], w: true, c: 'KQkq', e: -1, h: 0 });
  /** Coups pseudo-légaux de la couleur au trait : [départ, arrivée]. */
  function gen(s, capt) {
    const l = [], b = s.b, w = s.w; const add = (f, x, y, q) => { if (x < 0 || y < 0 || x > 7 || y > 7) return false; const t = y * 8 + x, p = b[t]; if (p === '.') { if (q !== 2 && !capt) l.push([f, t]); return q !== 2; } if (white(p) !== w && q !== 1) l.push([f, t]); return false; };
    for (let f = 0; f < 64; f++) {
      const p = b[f]; if (p === '.' || white(p) !== w) continue; const x = f & 7, y = f >> 3, P = p.toUpperCase();
      if (P === 'P') { const d = w ? -1 : 1; if (add(f, x, y + d, 1) !== false || b[(y + d) * 8 + x] === '.') if (y === (w ? 6 : 1) && b[(y + d) * 8 + x] === '.') add(f, x, y + 2 * d, 1); for (const e of [-1, 1]) { add(f, x + e, y + d, 2); if (s.e >= 0 && x + e >= 0 && x + e < 8 && (y + d) * 8 + x + e === s.e) l.push([f, s.e]); } }
      else if (P === 'N') for (const [a, c] of KN) add(f, x + a, y + c); else if (P === 'K') { for (const [a, c] of [...DI, ...OR]) add(f, x + a, y + c); if (!capt) { const r = w ? 56 : 0; if (f === r + 4) { if (s.c.includes(w ? 'K' : 'k') && b[r + 5] === '.' && b[r + 6] === '.' && !att(s, r + 4, !w) && !att(s, r + 5, !w)) l.push([f, r + 6]); if (s.c.includes(w ? 'Q' : 'q') && b[r + 3] === '.' && b[r + 2] === '.' && b[r + 1] === '.' && !att(s, r + 4, !w) && !att(s, r + 3, !w)) l.push([f, r + 2]); } } }
      else for (const [a, c] of P === 'B' ? DI : P === 'R' ? OR : [...DI, ...OR]) for (let k = 1; k < 8 && add(f, x + a * k, y + c * k); k++);
    }
    return l;
  }
  /** La case t est-elle attaquée par les blancs (w) ou les noirs ? */
  function att(s, t, w) { const x = t & 7, y = t >> 3, b = s.b, at = (a, c) => (a < 0 || c < 0 || a > 7 || c > 7 ? '.' : b[c * 8 + a]), is = (p, l) => p !== '.' && white(p) === w && l.includes(p.toUpperCase()); const d = w ? 1 : -1; if (is(at(x - 1, y + d), 'P') || is(at(x + 1, y + d), 'P')) return true; for (const [a, c] of KN) if (is(at(x + a, y + c), 'N')) return true; for (const [D, l] of [[DI, 'BQ'], [OR, 'RQ']]) for (const [a, c] of D) for (let k = 1; k < 8; k++) { const X = x + a * k, Y = y + c * k; if (X < 0 || Y < 0 || X > 7 || Y > 7) break; const p = b[Y * 8 + X]; if (p === '.') continue; if (is(p, l) || (k === 1 && is(p, 'K'))) return true; break; } return false; }
  function play(s, [f, t]) { const b = s.b.slice(), p = b[f], P = p.toUpperCase(), cp = b[t] !== '.'; b[t] = p; b[f] = '.'; let e = -1, c = s.c; if (P === 'P') { if (t === s.e) b[t + (s.w ? 8 : -8)] = '.'; if (Math.abs(t - f) === 16) e = (t + f) / 2; if (t < 8 || t > 55) b[t] = s.w ? 'Q' : 'q'; } if (P === 'K') { if (Math.abs(t - f) === 2) { const r = t > f ? t + 1 : t - 2, d = t > f ? t - 1 : t + 1; b[d] = b[r]; b[r] = '.'; } c = c.replace(s.w ? /[KQ]/g : /[kq]/g, ''); } for (const [q, l] of [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']]) if (f === q || t === q) c = c.replace(l, ''); return { b, w: !s.w, c, e, h: P === 'P' || cp ? 0 : s.h + 1 }; }
  const check = (s, w) => att(s, s.b.indexOf(w ? 'K' : 'k'), !w);
  const legal = (s) => gen(s).filter((m) => !check(play(s, m), s.w));
  /* Problèmes : recherche exacte d'un mat forcé en n coups (aucune estimation). */
  const mat1 = (s) => gen(s).find((m) => { const t = play(s, m); return check(t, t.w) && !check(t, s.w) && !legal(t).length; });
  /** Le camp au trait dans t est-il maté quoi qu'il réponde, en n - 1 coups de plus au maximum ? */
  function perdu(t, n) { const l = legal(t); if (!l.length) return check(t, t.w); if (n <= 1) return false; const v = (m) => (t.b[m[1]] !== '.' ? 2 : 0) + (/k/i.test(t.b[m[0]]) ? 1 : 0); return l.sort((a, b) => v(b) - v(a)).every((m) => mat(play(t, m), n - 1)); }
  function mat(s, n) { const u = mat1(s); if (u || n <= 1) return u; for (let k = 2; k <= n; k++) { const m = legal(s).map((x) => [x, play(s, x)]).sort((a, b) => check(b[1], b[1].w) - check(a[1], a[1].w)).find((x) => perdu(x[1], k)); if (m) return m[0]; } }
  const poor = (s) => { const l = s.b.filter((p) => p !== '.' && !/k/i.test(p)); return !l.length || (l.length === 1 && /[bn]/i.test(l[0])); };
  function score(s) { let v = 0, n = 0; for (let i = 0; i < 64; i++) if (s.b[i] !== '.' && !/[pk]/i.test(s.b[i])) n++; for (let i = 0; i < 64; i++) { const p = s.b[i]; if (p === '.') continue; const w = white(p), P = p.toUpperCase(), x = i & 7, y = w ? i >> 3 : 7 - (i >> 3), ce = 3.5 - Math.max(Math.abs(x - 3.5), Math.abs(y - 3.5)); let q = VAL[P]; if (P === 'P') q += (6 - y) * (n < 6 ? 16 : 5) + (x > 1 && x < 6 ? ce * 6 : 0); else if (P === 'N') q += ce * 14; else if (P === 'B') q += ce * 7 + (y === 7 ? -8 : 0); else if (P === 'R') q += y === 1 ? 20 : 0; else if (P === 'Q') q += ce * 3; else q += n < 6 ? ce * 14 : y === 7 ? (x === 6 || x === 2 ? 34 : 6) : -30; v += w ? q : -q; } return s.w ? v : -v; }
  let nodes = 0;
  function search(s, d, a, b) { if (!s.b.includes(s.w ? 'K' : 'k')) return -90000 - d; if (d <= 0) { const v = score(s); if (d <= -3 || nodes > 14000) return v; if (v >= b) return v; if (v > a) a = v; } const l = gen(s, d <= 0); nodes++; const w = (m) => (s.b[m[1]] === '.' ? 0 : VAL[s.b[m[1]].toUpperCase()] * 10 - VAL[s.b[m[0]].toUpperCase()]); l.sort((x, y) => w(y) - w(x)); let best = d <= 0 ? a : -99999; for (const m of l) { const v = -search(play(s, m), d - 1, -b, -a); if (v > best) best = v; if (v > a) a = v; if (a >= b) break; } return best; }
  function think(s, lv) { const l = U.shuffle(legal(s)); nodes = 0; if (lv === 0 && Math.random() < 0.3) return l[0]; const d = [0, 1, 2][lv]; let b = l[0], bv = -1e9; const w = (m) => (s.b[m[1]] === '.' ? 0 : 1); l.sort((x, y) => w(y) - w(x)); for (const m of l) { const v = -search(play(s, m), d, -1e6, -bv) + (lv < 2 ? U.rnd(0, [90, 25][lv]) : 0); if (v > bv) { bv = v; b = m; } } return b; }
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.s = init(); this.turn = 0; this.lt = [c.minutes * 60, c.minutes * 60]; this.rep = {}; this.cap = ['', '']; this.lm = null; this.bt = 1; this.after(); }
    after() { this.lg = legal(this.s); this.ck = check(this.s, this.s.w); const k = this.s.b.join('') + this.s.w + this.s.c; this.rep[k] = (this.rep[k] || 0) + 1; const o = 1 - this.turn; if (!this.lg.length) { if (this.ck) { this.sc[o] = 1; this.finish(`Échec et mat : ${this.P[o].name} gagne !`); } else this.finish('Pat : partie nulle'); } else if (this.rep[k] >= 3) this.finish('Nulle : trois fois la même position'); else if (this.s.h >= 100) this.finish('Nulle : cinquante coups sans prise ni pion'); else if (poor(this.s)) this.finish('Nulle : plus assez de pièces pour mater'); }
    mv(m) { const q = this.lg.find((l) => l[0] === m[0] && l[1] === m[1]); if (!q) return; const t = this.s.b[q[1]]; if (t !== '.') this.cap[this.turn] += t; this.s = play(this.s, q); this.lm = q; this.lt[this.turn] += this.cfg.inc; this.turn = 1 - this.turn; this.bt = U.rnd(0.7, 1.6); this.after(); this.ev(this.ck ? 'bad' : t !== '.' ? 'hit' : 'tock'); }
    input(i, a) { if (a.t === 'm' && i === this.turn) this.mv([a.f | 0, a.a | 0]); if (a.t === 'ab') { this.sc[1 - i] = 1; this.finish(`${this.P[i].name} abandonne : ${this.P[1 - i].name} gagne !`); } }
    step(dt) { const i = this.turn; this.lt[i] -= dt; if (this.lt[i] <= 0) { this.sc[1 - i] = 1; return this.finish(`Temps écoulé : ${this.P[1 - i].name} gagne !`); } if (this.bot(i) && (this.bt -= dt) <= 0) this.mv(think(this.s, this.cfg.bot)); }
    view() { return { b: this.s.b.join(''), m: this.lg, l: this.lm, k: this.ck ? 1 : 0, w: this.s.w ? 1 : 0, t: this.lt.map((t) => Math.max(0, Math.ceil(t))), c: this.cap }; }
  }
  /** Position écrite en notation courte (chiffres = cases vides), blancs au trait. */
  const lire = (t) => ({ b: [...t.replace(/\d+/g, (n) => '.'.repeat(+n))], w: true, c: '', e: -1, h: 0 });
  /** Mode solo : les blancs jouent et matent en n coups. Toute solution exacte est acceptée, pas seulement celle prévue. */
  class Prob extends GM.Base {
    constructor(c, P) { super(c, P); this.lvs = Array.from({ length: c.problemes }, (_, k) => (c.niveau === 'prog' ? 1 + Math.min(2, Math.floor(k * 3 / c.problemes)) : +c.niveau)); this.tas = {}; this.k = -1; this.pts = 0; this.sans = 0; this.next(); }
    next() {
      this.k++; if (this.k >= this.lvs.length) return this.finish(`${this.pts} point${this.pts > 1 ? 's' : ''} sur ${this.lvs.length * 3} · ${this.sans} résolu${this.sans > 1 ? 's' : ''} du premier coup`);
      const n = this.lvs[this.k]; if (!this.tas[n] || !this.tas[n].length) this.tas[n] = U.shuffle(GM.PROBLEMES[n].slice());
      this.s0 = lire(this.tas[n].pop()); this.N = n; this.val = 3; this.vu = false; this.debut();
    }
    debut() { this.s = this.s0; this.n = this.N; this.lm = null; this.aide = -1; this.ph = 'jeu'; this.pret(); }
    pret() { this.turn = 0; this.ph = this.vu ? 'montre' : 'jeu'; this.lg = legal(this.s); this.bt = this.vu ? 1.1 : U.rnd(1, 2.5); this.info = `Problème ${this.k + 1}/${this.lvs.length} · ${this.pts} pt${this.pts > 1 ? 's' : ''}`; }
    cle() { return mat(this.s, this.n); }
    mv(m) {
      const q = this.lg.find((l) => l[0] === m[0] && l[1] === m[1]); if (!q) return; this.av = [this.s, this.lm]; this.s = play(this.s, q); this.lm = q; this.aide = -1; this.turn = -1; this.lg = [];
      if (!perdu(this.s, this.n)) { this.ph = 'non'; this.tm = 1.5; this.val = Math.max(1, this.val - 1); this.ev('bad'); return; }
      const l = legal(this.s); this.ev(l.length ? 'tock' : 'win');
      if (!l.length) { this.ph = 'mat'; this.tm = 2.6; if (!this.vu) { this.pts += this.val; this.sc[0] = this.pts; if (this.val === 3) this.sans++; } this.info = `Problème ${this.k + 1}/${this.lvs.length} · ${this.pts} pt${this.pts > 1 ? 's' : ''}`; return; }
      this.n--; this.ph = 'rep'; this.tm = 0.8;
    }
    /** Défense des noirs : celle qui tient le plus longtemps. */
    repondre() { const l = U.shuffle(legal(this.s)), d = l.find((m) => !mat(play(this.s, m), this.n - 1)) || l[0]; this.s = play(this.s, d); this.lm = d; this.ev('tock'); this.pret(); }
    input(i, a) {
      if (i !== 0 || this.over) return;
      if (a.t === 'm' && this.ph === 'jeu') this.mv([a.f | 0, a.a | 0]);
      if (a.t === 'ind' && this.ph === 'jeu' && this.aide < 0) { this.aide = this.cle()[0]; this.val = Math.max(1, this.val - 1); }
      if (a.t === 'sol' && this.ph === 'jeu') { this.vu = true; this.val = 0; this.pret(); }
    }
    step(dt) {
      if (this.ph === 'jeu') { if (this.bot(0) && (this.bt -= dt) <= 0) this.mv(Math.random() < [0.4, 0.75, 1][this.cfg.bot] ? this.cle() : U.pick(this.lg)); return; }
      if (this.ph === 'montre') { if ((this.bt -= dt) <= 0) this.mv(this.cle()); return; }
      if ((this.tm -= dt) > 0) return;
      if (this.ph === 'non') { [this.s, this.lm] = this.av; this.pret(); } else if (this.ph === 'rep') this.repondre(); else if (this.ph === 'mat') this.next();
    }
    view() { return { b: this.s.b.join(''), m: this.ph === 'jeu' ? this.lg : [], l: this.lm, k: check(this.s, this.s.w) ? 1 : 0, w: this.s.w ? 1 : 0, t: [0, 0], c: ['', ''], pb: { n: this.n, N: this.N, ph: this.ph, a: this.aide, v: this.val, vu: this.vu ? 1 : 0 } }; }
  }
  /** Pièces dessinées pour ce jeu, dans un carré de 100. */
  function piece(c, p, x, y, z) { const w = white(p), P = p.toUpperCase(); c.save(); c.translate(x, y); c.scale(z / 100, z / 100); c.fillStyle = w ? '#fffdf5' : '#1c1c28'; c.strokeStyle = w ? '#1c1c28' : '#fffdf5'; c.lineWidth = 4; c.lineJoin = 'round'; const poly = (...l) => { c.beginPath(); for (let i = 0; i < l.length; i += 2) c.lineTo(l[i], l[i + 1]); c.closePath(); c.fill(); c.stroke(); }, base = () => { U.rr(c, -30, 26, 60, 13, 4); c.fill(); c.stroke(); };
    if (P === 'P') { poly(-19, 26, -9, -4, 9, -4, 19, 26); U.circ(c, 0, -14, 14); c.fill(); c.stroke(); } if (P === 'R') { poly(-20, 26, -16, -10, 16, -10, 20, 26); poly(-25, -10, -25, -34, -13, -34, -13, -26, -6, -26, -6, -34, 6, -34, 6, -26, 13, -26, 13, -34, 25, -34, 25, -10); } if (P === 'N') { poly(-20, 26, -12, 2, -27, 8, -31, -4, -12, -26, -8, -39, 3, -31, 19, -18, 24, 6, 21, 26); U.circ(c, -6, -17, 3); c.fillStyle = c.strokeStyle; c.fill(); c.fillStyle = w ? '#fffdf5' : '#1c1c28'; } if (P === 'B') { poly(-18, 26, -9, 6, 9, 6, 18, 26); c.beginPath(); c.moveTo(0, -36); c.quadraticCurveTo(28, -8, 11, 8); c.lineTo(-11, 8); c.quadraticCurveTo(-28, -8, 0, -36); c.fill(); c.stroke(); c.beginPath(); c.moveTo(4, -22); c.lineTo(-7, -6); c.stroke(); U.circ(c, 0, -38, 5); c.fill(); c.stroke(); } if (P === 'Q') { poly(-21, 26, -31, -24, -14, -4, -11, -34, 0, -8, 11, -34, 14, -4, 31, -24, 21, 26); for (const [a, b] of [[-31, -26], [-11, -36], [11, -36], [31, -26]]) { U.circ(c, a, b, 5); c.fill(); c.stroke(); } } if (P === 'K') { poly(-22, 26, -29, -8, -14, -18, 0, -8, 14, -18, 29, -8, 22, 26); poly(-4, -12, -4, -25, -13, -25, -13, -33, -4, -33, -4, -42, 4, -42, 4, -33, 13, -33, 13, -25, 4, -25, 4, -12); } base(); c.restore(); }
  GM.engine('echecs', {
    create: (c, P) => (c.mode === 'mat' ? new Prob(c, P) : new G(c, P)), draw: true, nocount: true, noscore: true, fixedOrder: true, hud: 'left', cursor: 'pointer', hz: 8, pad: [20, 226, 56, 226],
    keys: 'Clique une pièce puis sa case, ou fais-la glisser. Le pion arrivé au bout devient une dame',
    theme: { bg: '#e8b04a', fg: '#1c1c28', ac: '#c8321f', panel: '#fffdf5', font: "'Archivo Black',sans-serif", gfont: 'Archivo+Black', rad: '0px' },
    client(C) {
      let v = null, sel = -1, dr = false; const S = 100, fl = C.me === 1, ix = (x, y) => { let a = Math.floor(x / S), b = Math.floor(y / S); if (a < 0 || b < 0 || a > 7 || b > 7) return -1; if (fl) { a = 7 - a; b = 7 - b; } return b * 8 + a; }, xy = (i) => (fl ? [7 - (i & 7), 7 - (i >> 3)] : [i & 7, i >> 3]), my = () => v && C.snap.tu === C.me && !C.snap.ov;
      const solo = C.cfg.mode === 'mat'; C.ui.innerHTML = '<button type="button" class="ech-ab">Abandonner</button><div class="ech-pb" hidden><b></b><p></p><div><button type="button" data-t="ind">Indice</button><button type="button" data-t="sol">Solution</button></div></div>'; const ab = C.ui.firstChild, pb = C.ui.lastChild; pb.hidden = !solo; pb.querySelectorAll('button').forEach((b) => (b.onclick = () => C.send({ t: b.dataset.t }))); let sure = 0; ab.hidden = C.me < 0 || solo; ab.onclick = () => { if (Date.now() - sure < 3000) C.send({ t: 'ab' }); else { sure = Date.now(); ab.textContent = 'Sûr ? Reclique'; setTimeout(() => { ab.textContent = 'Abandonner'; }, 3000); } };
      const go = (t) => { if (v.m.some((m) => m[0] === sel && m[1] === t)) { C.send({ t: 'm', f: sel, a: t }); sel = -1; return true; } return false; }, tm = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
      return {
        press(x, y) { if (!my()) return; const i = ix(x, y); if (i < 0) { sel = -1; return; } if (sel >= 0 && go(i)) return; sel = v.b[i] !== '.' && white(v.b[i]) === (C.me === 0) ? i : -1; dr = sel >= 0; }, release(x, y) { if (dr && my() && sel >= 0) { const i = ix(x, y); if (i !== sel) go(i); } dr = false; },
        draw(c, w, h, g) {
          v = g; if (!my()) sel = -1; c.fillStyle = '#e8b04a'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8321f'; c.beginPath(); c.moveTo(0, h); c.lineTo(w * 0.42, h); c.lineTo(0, h * 0.3); c.fill(); c.fillStyle = '#27557b'; U.circ(c, w * 0.93, h * 0.12, h * 0.33); c.fill(); C.fit(c, 800, 800); c.fillStyle = '#1c1c28'; c.fillRect(-10, -10, 820, 820);
          for (let i = 0; i < 64; i++) { const [x, y] = xy(i); c.fillStyle = (x + y) % 2 ? '#4f7f95' : '#f1e6cc'; c.fillRect(x * S, y * S, S, S); if (g.l && g.l.includes(i)) { c.fillStyle = 'rgba(232,176,74,.6)'; c.fillRect(x * S, y * S, S, S); } if (i === sel) { c.fillStyle = 'rgba(200,50,31,.45)'; c.fillRect(x * S, y * S, S, S); } if (g.k && g.b[i] === (g.w ? 'K' : 'k')) { c.fillStyle = '#c8321f'; U.circ(c, (x + 0.5) * S, (y + 0.5) * S, 47); c.fill(); } }
          for (let i = 0; i < 64; i++) if (g.b[i] !== '.' && !(dr && i === sel)) { const [x, y] = xy(i); piece(c, g.b[i], (x + 0.5) * S, (y + 0.55) * S, 98); } if (sel >= 0) for (const m of g.m) if (m[0] === sel) { const [x, y] = xy(m[1]); c.fillStyle = 'rgba(200,50,31,.75)'; U.circ(c, (x + 0.5) * S, (y + 0.5) * S, 13); c.fill(); } if (dr && sel >= 0) piece(c, g.b[sel], ...C.world(C.mx, C.my), 112);
          c.font = '15px "Archivo Black",sans-serif'; c.fillStyle = 'rgba(28,28,40,.55)'; c.textAlign = 'left'; for (let k = 0; k < 8; k++) { c.fillText(fl ? k + 1 : 8 - k, 4, k * S + 18); c.fillText('abcdefgh'[fl ? 7 - k : k], k * S + 86, 794); }
          if (g.pb) {
            const p = g.pb, mots = { jeu: [`Mat en ${p.n} coup${p.n > 1 ? 's' : ''}`, p.n < p.N ? 'Bien joué, continue.' : 'Les blancs jouent et gagnent, quoi que fassent les noirs.'], rep: [p.vu ? 'Solution' : 'Bien vu', 'Les noirs répondent…'], non: ['Pas ce coup-là', 'Les noirs s’en sortent. Réessaie.'], mat: ['Échec et mat', p.vu ? 'Voilà la solution : 0 point.' : `+${p.v} point${p.v > 1 ? 's' : ''}`], montre: ['Solution', 'Regarde bien…'] }[p.ph];
            pb.className = `ech-pb ${p.ph}`; if (pb.dataset.s !== mots.join()) { pb.dataset.s = mots.join(); pb.children[0].textContent = mots[0]; pb.children[1].textContent = mots[1]; } pb.children[2].hidden = C.me < 0; for (const b of pb.querySelectorAll('button')) b.disabled = p.ph !== 'jeu' || (b.dataset.t === 'ind' && p.a >= 0);
            if (p.a >= 0) { const [x, y] = xy(p.a); c.strokeStyle = '#c8321f'; c.lineWidth = 7; c.strokeRect(x * S + 5, y * S + 5, 90, 90); } return;
          }
          const sm = C.W < 760; for (const k of [0, 1]) { const top = (k === 0) === fl, X = sm ? (top ? 0 : 410) : 826, Y = sm ? 822 : top ? 0 : 640; c.fillStyle = C.snap.tu === k ? '#c8321f' : '#1c1c28'; c.fillRect(X, Y, 190, 74); c.fillStyle = '#fffdf5'; c.textAlign = 'left'; c.font = '38px "Archivo Black",sans-serif'; c.fillText(tm(g.t[k]), X + 14, Y + 52); if (!sm) { [...g.c[k]].sort((a, b) => VAL[b.toUpperCase()] - VAL[a.toUpperCase()]).forEach((p, q) => piece(c, p, X + 16 + (q % 8) * 23, Y + (top ? 100 : -58) + Math.floor(q / 8) * 32, 34)); } }
        },
      };
    },
  });
  GM.ENG.echecs.rules = { init, legal, play, check, mat, perdu, think };
})();
