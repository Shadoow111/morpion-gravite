/* Grand Prix du Salon : petites voitures sur un circuit de ruban adhésif. Habillage : parquet, jouets, étiquettes. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, K = GM.K, LARG = 190, HUILE = 9, TETE = 0.6; // largeur de piste, durée d'une flaque, durée d'un tête-à-queue
  const MAPS = {
    haricot: [[300, 350], [1000, 200], [1700, 300], [2150, 700], [1850, 1200], [1300, 960], [880, 1280], [330, 1050]],
    epingle: [[250, 280], [900, 230], [1500, 230], [2080, 300], [2130, 620], [1600, 700], [900, 610], [640, 850], [1050, 1060], [1850, 1010], [2180, 1250], [1800, 1500], [900, 1470], [300, 1330], [170, 800]],
    serpentin: [[280, 750], [480, 270], [880, 300], [960, 800], [1260, 1010], [1470, 520], [1850, 260], [2230, 600], [2080, 1100], [1700, 1420], [1000, 1480], [420, 1280]],
  };
  /** Courbe fermée passant par les points, découpée tous les 20 px. */
  const cache = {};
  function track(m) {
    return cache[m] || (cache[m] = courbe(MAPS[m] || MAPS.haricot));
  }
  function courbe(P) {
    const n = P.length, l = [];
    for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n]; for (let k = 0; k < 60; k++) { const t = k / 60, f = (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); l.push([f(0), f(1)]); } }
    const r = [l[0]]; for (const p of l) { const q = r[r.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= 20) r.push(p); }
    if (r.length > 2 && Math.hypot(r[0][0] - r[r.length - 1][0], r[0][1] - r[r.length - 1][1]) < 8) r.pop(); return angles(r);
  }
  const angles = (r) => r.map((p, i) => { const q = r[(i + 1) % r.length]; return [p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0])]; });
  /** Circuit de la partie : piste (T[0] = ligne d'arrivée) et boîtes à objets. */
  const perso = new WeakMap();
  function circuit(c) {
    if (c.map !== 'perso' || !c.perso) { const T = track(c.map); return { T, B: boxes(T) }; }
    let v = perso.get(c.perso); if (!v) perso.set(c.perso, (v = depuis(c.perso.pages[0]))); return v;
  }
  function depuis(p) {
    const un = (t) => p.o.find((o) => o.t === t), l = un('ligne') || { x: 0, y: 0, s: 1 }; let T = courbe(un('circuit') ? un('circuit').p : MAPS.haricot); if (l.s < 0) T = angles(T.map((q) => [q[0], q[1]]).reverse());
    let b = 0, bd = 1e9; T.forEach((q, i) => { const d = Math.hypot(q[0] - l.x, q[1] - l.y); if (d < bd) { bd = d; b = i; } }); return { T: T.slice(b).concat(T.slice(0, b)), B: p.o.filter((o) => o.t === 'boite').map((o) => [o.x, o.y]) };
  }
  GM.KARTS = {}; for (const m in MAPS) GM.KARTS[m] = () => track(m); // circuits connus du classement (records.js)
  const boxes = (T) => { const l = []; for (let b = 1; b <= 4; b++) for (const o of [-40, 40]) { const p = T[Math.floor(b * T.length / 4.5)]; l.push([p[0] - Math.sin(p[2]) * o, p[1] + Math.cos(p[2]) * o]); } return l; };
  /* ---------- Dessin commun à la partie et à l'éditeur ---------- */
  const trace = (c, T) => { c.beginPath(); T.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
  function sol(c, X0, Y0, X1, Y1) { for (let y = Math.floor(Y0 / 70) * 70; y < Y1; y += 70) { const r = Math.round(y / 70); c.fillStyle = ['#c08a56', '#b98250', '#c69260'][((r % 3) + 3) % 3]; c.fillRect(X0, y, X1 - X0, 68); c.fillStyle = 'rgba(70,40,15,.28)'; for (let x = Math.floor(X0 / 420) * 420 + ((r % 2) ? 210 : 0); x < X1; x += 420) c.fillRect(x, y, 3, 68); } }
  function piste(c, T, sansLigne) {
    const line = (q) => trace(q, T);
    c.lineJoin = 'round'; line(c); c.strokeStyle = 'rgba(50,25,10,.25)'; c.lineWidth = LARG + 26; c.stroke(); line(c); c.strokeStyle = '#d7263d'; c.lineWidth = LARG + 16; c.stroke(); line(c); c.strokeStyle = '#fff3dc'; c.setLineDash([42, 42]); c.stroke(); c.setLineDash([]); line(c); c.strokeStyle = '#4c5b70'; c.lineWidth = LARG; c.stroke(); line(c); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 4; c.setLineDash([30, 34]); c.stroke(); c.setLineDash([]);
    if (!sansLigne) damier(c, T[0]);
  }
  const damier = (c, q) => { c.save(); c.translate(q[0], q[1]); c.rotate(q[2]); for (let y = 0; y < LARG / 19; y++) for (let x = 0; x < 3; x++) { c.fillStyle = (x + y) % 2 ? '#111' : '#fff'; c.fillRect(x * 19 - 28, y * 19 - LARG / 2, 19, 19); } c.restore(); };
  GM.KT = { LARG, courbe, depuis, sol, piste, damier };
  class G extends GM.Base {
    constructor(c, P) {
      super(c, P); const Z = circuit(c); this.T = Z.T; this.N = this.T.length; this.bx = Z.B.map((b) => ({ x: b[0], y: b[1], r: 0 })); this.oil = []; this.ms = []; this.id = 0; this.done = 0; this.end = 0;
      this.s = P.map((p, i) => { const g = -4 - i * 3, q = this.at(g), o = i % 2 ? 34 : -34; return { i, pr: g, x: q[0] - Math.sin(q[2]) * o, y: q[1] + Math.cos(q[2]) * o, a: q[2], gh: 0, vx: 0, vy: 0, it: 0, tb: 0, sp: 0, f: 0, of: U.rnd(-32, 32), w: 0, tl: -1, tj: [], bt: 0, dt: 0 }; });
    }
    /** Chronomètre : le tour part au passage de la ligne ; le trajet est noté tous les dixièmes pour servir de fantôme. */
    chrono(s) {
      const n = Math.floor(s.pr / this.N); if (s.pr < 0 || n <= s.nl) { if (s.tl >= 0 && !s.fin) this.trace(s); if (this.cfg.speed !== 1) s.ko = true; if (this.cfg.items || s.it) s.ob = true; return; }
      const L = this.T[0], d = (s.x - L[0]) * Math.cos(L[2]) + (s.y - L[1]) * Math.sin(L[2]), v = Math.max(60, s.vx * Math.cos(L[2]) + s.vy * Math.sin(L[2])), t = this.t - U.clamp(d / v, -0.1, 0.1);
      if (s.tl >= 0) {
        const ms = Math.round((t - s.tl) * 1000), R = GM.Records; s.dt = ms; if (!s.bt || ms < s.bt) s.bt = ms; s.tj.push(Math.round(s.x), Math.round(s.y), Math.round((s.a % 6.28319) * 100));
        if (this.P[s.i].type !== 'bot' && !s.ko && this.cfg.map !== 'perso') { // une carte personnalisée n'entre pas au classement
          const k = `${this.cfg.map}|${s.ob ? 1 : 0}`, f = R && R.fantome(k); this.ev('tour', s.x, s.y, { i: s.i, t: ms, k, p: !f || ms < f.t ? s.tj : undefined }); }
      }
      s.nl = n; s.tl = t; s.tj = []; s.ko = this.cfg.speed !== 1; s.ob = !!(this.cfg.items || s.it); this.trace(s);
    }
    trace(s) { while (s.tj.length / 3 <= (this.t - s.tl) * 10) s.tj.push(Math.round(s.x), Math.round(s.y), Math.round((s.a % 6.28319) * 100)); }
    at(k) { return this.T[((Math.round(k) % this.N) + this.N) % this.N]; }
    use(s) { if (!s.it || s.sp > 0 || s.fin) return; const it = s.it; s.it = 0; if (it === 1) { s.tb = 1.5; this.ev('jump', s.x, s.y); } else if (it === 2) { this.oil.push({ i: ++this.id, x: s.x - Math.cos(s.a) * 55, y: s.y - Math.sin(s.a) * 55, o: s.i, t: HUILE }); this.ev('splash', s.x, s.y); } else if (it === 4) { s.gh = 5; this.ev('pop', s.x, s.y); } else { this.ms.push({ i: ++this.id, x: s.x, y: s.y, pr: s.pr + 2, o: s.i, t: 3.5 }); this.ev('shot', s.x, s.y); } }
    spin(s, by) { if (s.sp > 0 || s.im > 0 || s.gh > 0) return; s.sp = TETE; s.a0 = s.a; s.im = 2.2; s.vx *= 0.6; s.vy *= 0.6; this.ev('hit', s.x, s.y); if (by !== undefined && by !== s.i) this.say(`${this.P[by].name} fait déraper ${this.P[s.i].name}`); }
    input(i, a) { if (a.t === 'o') this.use(this.s[i]); }
    step(dt) {
      const lead = Math.max(...this.s.map((s) => s.pr));
      for (const b of this.bx) b.r = Math.max(0, b.r - dt);
      for (const s of this.s) {
        const P = this.P[s.i]; if (P.out) continue; let k = P.k; s.tb = Math.max(0, s.tb - dt); s.gh = Math.max(0, s.gh - dt); s.im = Math.max(0, (s.im || 0) - dt);
        let pow = 1; const auto = this.bot(s.i) || s.fin;
        if (auto) { const lv = this.cfg.bot, q = this.at(s.pr + 9), tx = q[0] - Math.sin(q[2]) * s.of, ty = q[1] + Math.cos(q[2]) * s.of, d = U.dang(s.a, Math.atan2(ty - s.y, tx - s.x)); k = (Math.abs(d) < 0.9 || s.f < 130 ? K.U : 0) | (d > 0.07 ? K.R : d < -0.07 ? K.L : 0); pow = [0.8, 0.9, 0.985][lv] + (lead - s.pr > 25 ? 0.05 : 0); if (s.it && !s.fin) { s.w += dt; if (s.w > 1.2 + s.i * 0.2) { s.w = 0; this.use(s); } } }
        const ch = Math.cos(s.a), sh = Math.sin(s.a); let f = s.vx * ch + s.vy * sh, l = -s.vx * sh + s.vy * ch;
        let b = 0, bd = 1e9; for (let d = -7; d <= 12; d++) { const q = this.at(s.pr + d), e = Math.hypot(q[0] - s.x, q[1] - s.y); if (e < bd) { bd = e; b = d; } } s.pr += b; this.chrono(s); const off = bd > LARG / 2 + 6;
        if (bd > 330) { const q = this.at(s.pr); s.x = q[0]; s.y = q[1]; s.a = q[2]; s.vx = s.vy = 0; s.ko = true; continue; }
        if (s.sp > 0) { // tête-à-queue : un tour complet, la voiture glisse tout droit et repart dans sa direction d'entrée
          s.sp = Math.max(0, s.sp - dt); s.a = s.a0 + 6.28319 * (s.sp ? 1 - s.sp / TETE : 0); s.vx *= 1 - 0.7 * dt; s.vy *= 1 - 0.7 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.f = Math.hypot(s.vx, s.vy); continue; } { const th = (k & K.U ? 1 : 0) - (k & K.D ? 0.6 : 0), st = (k & K.R ? 1 : 0) - (k & K.L ? 1 : 0); s.a += st * 2.9 * U.clamp(f / 170, -1, 1) * dt; f += (th * 470 * pow * this.cfg.speed * (s.tb > 0 ? 1.75 : 1) - f * (off && s.tb <= 0 ? 2.7 : 1.05)) * dt; }
        l *= Math.exp(-4.6 * dt); const c2 = Math.cos(s.a), s2 = Math.sin(s.a); s.vx = f * c2 - l * s2; s.vy = f * s2 + l * c2; s.x += s.vx * dt; s.y += s.vy * dt; s.f = f;
        if (!s.it && !s.fin && this.cfg.items) for (const q of this.bx) if (!q.r && Math.hypot(q.x - s.x, q.y - s.y) < 34) { q.r = 7; s.it = U.int(1, 4); this.ev('pick', s.x, s.y); }
        for (const o of this.oil) if (Math.hypot(o.x - s.x, o.y - s.y) < 34 && !(o.o === s.i && o.t > HUILE - 1) && !s.gh) { o.t = 0; this.spin(s, o.o); }
        if (!s.fin) { const lap = s.pr / this.N; this.sc[s.i] = Math.max(0, Math.floor(lap) * 100 + Math.floor((lap - Math.floor(lap)) * 20) * 5); if (lap >= this.cfg.laps) { s.fin = true; this.sc[s.i] = 10000 - ++this.done; this.ev('win', s.x, s.y); this.say(`${P.name} franchit la ligne : ${this.done}${this.done === 1 ? 'er' : 'e'} !`); if (!this.end) this.end = this.t + 30; } }
      }
      for (let i = 0; i < this.s.length; i++) for (let j = 0; j < i; j++) { const a = this.s[i], b = this.s[j]; if (this.P[a.i].out || this.P[b.i].out || a.gh || b.gh) continue; const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy) || 1; if (d < 34) { const p = (34 - d) / 2, nx = dx / d, ny = dy / d; a.x += nx * p; a.y += ny * p; b.x -= nx * p; b.y -= ny * p; const r = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (r < 0) { a.vx -= r * nx * 0.7; a.vy -= r * ny * 0.7; b.vx += r * nx * 0.7; b.vy += r * ny * 0.7; } } }
      for (const m of this.ms) { m.t -= dt; m.pr += 46 * dt; const q = this.at(m.pr + 2), h = this.s.filter((s) => s.i !== m.o && !this.P[s.i].out && !s.fin && !s.gh && Math.hypot(s.x - m.x, s.y - m.y) < 190).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0], tx = h ? h.x : q[0], ty = h ? h.y : q[1], a = Math.atan2(ty - m.y, tx - m.x); m.x += Math.cos(a) * 900 * dt; m.y += Math.sin(a) * 900 * dt; if (h && Math.hypot(h.x - m.x, h.y - m.y) < 32) { m.t = 0; this.spin(h, m.o); } }
      this.ms = this.ms.filter((m) => m.t > 0); this.oil = this.oil.filter((o) => (o.t -= dt) > 0);
      const run = this.active().filter((i) => !this.s[i].fin); this.info = this.end ? `Fin dans ${Math.max(0, Math.ceil(this.end - this.t))} s` : `${this.cfg.laps} tour${this.cfg.laps > 1 ? 's' : ''}`;
      if (!run.length || (this.end && this.t > this.end) || this.t > 900) { const s = this.s[0]; this.finish(this.cfg.mode === 'chrono' ? (s.bt ? `Meilleur tour : ${GM.Records ? GM.Records.temps(s.bt) : s.bt}` : 'Aucun tour bouclé') : null); }
    }
    view() { return { k: this.s.map((s) => ({ i: s.i, x: U.r1(s.x), y: U.r1(s.y), a: U.r2(s.a), t: s.tb > 0 ? 1 : 0, g: s.gh > 0 ? 1 : 0, o: s.it, f: Math.round(s.f || 0), l: s.nl === undefined ? -1 : s.nl, c: s.tl < 0 || s.fin ? -1 : Math.round((this.t - s.tl) * 1000), d: s.dt, r: s.bt })), b: this.bx.map((b) => (b.r ? 0 : 1)).join(''), h: this.oil.map((o) => [Math.round(o.x), Math.round(o.y), U.r1(o.t)]), m: this.ms.map((m) => ({ i: m.i, x: Math.round(m.x), y: Math.round(m.y) })) }; }
  }
  GM.engine('karts', {
    create: (c, P) => new G(c, P), lerp: ['k', 'm'], board: ['map'], freshScore: true, outil: { html: () => GM.Records.PODIUM, titre: 'Meilleurs tours', clic: (C) => GM.Records.ouvrir(C.cfg.map, C.cfg.items) }, hud: 'left', pads: 'UDLRF', tlabel: { F: 'Objet' }, score: (s) => (s >= 9000 ? `${10000 - s}${s === 9999 ? 'er' : 'e'}` : `tour ${Math.floor(s / 100) + 1}`),
    keys: '{MOVE} : accélérer, freiner, tourner. {F} : utiliser l’objet (turbo, flaque d’huile, bille ou voile d’invisibilité)',
    theme: { bg: '#b98452', fg: '#2b1a10', ac: '#d7263d', panel: 'rgba(255,248,232,.94)', font: "'Bungee',sans-serif", gfont: 'Bungee', rad: '5px' },
    client(C) {
      const { T, B } = circuit(C.cfg), sm = [], R = GM.Records; let cx = null, cy = 0, fan = null, ft = 0, fl = -2;
      const line = (c) => trace(c, T);
      let bg = null; const MG = 450, Q = 0.8;
      const decor = (c) => { c.scale(Q, Q); c.translate(MG, MG); sol(c, -MG, -MG, 2600 + MG, 1800 + MG); piste(c, T); };
      const voiture = (c, col) => { c.fillStyle = '#1b1b22'; for (const [x, y] of [[-17, -19], [10, -19], [-17, 11], [10, 11]]) { U.rr(c, x, y, 13, 8, 3); c.fill(); } c.fillStyle = col; U.rr(c, -25, -14, 50, 28, 9); c.fill(); c.fillStyle = U.shade(col, -0.35); c.fillRect(-25, -14, 7, 28); c.fillStyle = '#fff'; c.fillRect(-10, -3, 32, 6); };
      /** Fantôme du record : il part quand je passe la ligne, et ne change qu'au tour suivant. */
      const fantome = (c, k, dt) => {
        if (!k || k.c < 0 || !C.cfg.fantome || C.cfg.speed !== 1) { fl = -2; fan = null; return; } if (k.l !== fl) { fl = k.l; ft = k.c; fan = R.fantome(R.cle(C.cfg.map, C.cfg.items)); } else { ft += dt * 1000; if (Math.abs(ft - k.c) > 160) ft = k.c; } if (!fan) return;
        const n = fan.p.length / 3, q = ft / R.PAS, a = Math.floor(q); if (a >= n - 1) return; const f = q - a, P = fan.p, i = a * 3, x = P[i] + (P[i + 3] - P[i]) * f, y = P[i + 1] + (P[i + 4] - P[i + 1]) * f, an = P[i + 2] / 100 + U.dang(P[i + 2] / 100, P[i + 5] / 100) * f;
        c.save(); c.translate(x, y); c.globalAlpha = 0.42; c.save(); c.rotate(an); voiture(c, '#dfe9ff'); c.restore(); c.globalAlpha = 0.85; c.fillStyle = '#fff'; c.strokeStyle = '#2b1a10'; c.lineWidth = 4; c.font = '13px Bungee,sans-serif'; c.textAlign = 'center'; const t = `Fantôme de ${fan.n}`; c.strokeText(t, 0, -28); c.fillText(t, 0, -28); c.restore(); return [x, y];
      };
      return {
        fx(e) { if (e.s !== 'tour' || !e.d || !C.P[e.d.i]) return; const p = C.P[e.d.i]; if (R.tour(e.d.k, p.name, e.d.t, e.d.p || [])) { GM.Arcade.toast(`Record du circuit : ${p.name}, ${R.temps(e.d.t)}`); C.sfx('win'); } },
        key(k, e) { if (k === 'F' && !e.repeat) C.send({ t: 'o' }); },
        draw(c, w, h, g, dt) {
          const f = g.k[C.me >= 0 && !(C.snap.out || [])[C.me] ? C.me : C.snap.sc.indexOf(Math.max(...C.snap.sc))] || g.k[0]; if (cx === null) { cx = f.x; cy = f.y; } const e = 1 - Math.pow(0.0008, dt); cx += (f.x + Math.cos(f.a) * 110 - cx) * e; cy += (f.y + Math.sin(f.a) * 110 - cy) * e;
          const s = Math.max(0.45, Math.min(w / 1250, h / 780) * 1.05); c.save(); c.translate(w / 2, h / 2); c.scale(s, s); c.translate(-cx, -cy); const X0 = cx - w / 2 / s, X1 = cx + w / 2 / s, Y0 = cy - h / 2 / s, Y1 = cy + h / 2 / s;
          if (!bg) bg = U.bake((2600 + 2 * MG) * Q, (1800 + 2 * MG) * Q, decor); c.fillStyle = '#b98250'; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0); c.drawImage(bg, -MG, -MG, bg.width / Q, bg.height / Q);
          B.forEach((b, i) => { if (g.b[i] !== '1') return; c.save(); c.translate(b[0], b[1]); c.rotate(performance.now() / 700 + i); c.fillStyle = '#ffd23f'; c.strokeStyle = '#7a4b00'; c.lineWidth = 3; U.rr(c, -15, -15, 30, 30, 6); c.fill(); c.stroke(); c.fillStyle = '#7a4b00'; c.font = '22px Bungee,sans-serif'; c.textAlign = 'center'; c.fillText('?', 0, 8); c.restore(); });
          for (const o of g.h) { c.globalAlpha = Math.min(1, o[2] / 1.5); c.fillStyle = 'rgba(25,18,30,.85)'; c.beginPath(); c.ellipse(o[0], o[1], 32, 24, 0.4, 0, 7); c.fill(); c.fillStyle = 'rgba(180,120,255,.4)'; c.beginPath(); c.ellipse(o[0] - 7, o[1] - 6, 12, 6, 0.4, 0, 7); c.fill(); c.globalAlpha = 1; }
          const fp = fantome(c, C.me >= 0 ? g.k[C.me] : null, dt), hid = (k) => k.g && k.i !== C.me && C.me >= 0; for (const k of g.k) if (k.t && !hid(k)) sm.push([k.x - Math.cos(k.a) * 28, k.y - Math.sin(k.a) * 28, 0.5]); while (sm.length > 60) sm.shift(); for (const p of sm) { p[2] -= dt; if (p[2] > 0) { c.fillStyle = `rgba(255,${140 + p[2] * 200 | 0},40,${p[2]})`; U.circ(c, p[0], p[1], 6 + (0.5 - p[2]) * 26); c.fill(); } }
          for (const k of g.k) { if (C.snap.out[k.i] || hid(k)) continue; const col = C.P[k.i].color; c.save(); if (k.g) c.globalAlpha = 0.45; c.translate(k.x, k.y); c.fillStyle = 'rgba(0,0,0,.3)'; c.save(); c.rotate(k.a); U.rr(c, -22, -12, 50, 32, 8); c.fill(); c.fillStyle = '#1b1b22'; for (const [x, y] of [[-17, -19], [10, -19], [-17, 11], [10, 11]]) { U.rr(c, x, y, 13, 8, 3); c.fill(); } c.fillStyle = col; U.rr(c, -25, -14, 50, 28, 9); c.fill(); c.fillStyle = U.shade(col, -0.35); c.fillRect(-25, -14, 7, 28); c.fillStyle = '#fff'; c.fillRect(-10, -3, 32, 6); c.fillStyle = '#ffe0c2'; U.circ(c, -4, 0, 8); c.fill(); c.restore(); c.fillStyle = '#fff'; c.strokeStyle = '#2b1a10'; c.lineWidth = 4; c.font = '15px Bungee,sans-serif'; c.textAlign = 'center'; c.strokeText(C.name(k.i), 0, -30); c.fillText(C.name(k.i), 0, -30); c.restore(); }
          for (const m of g.m) { c.fillStyle = '#35c2ff'; U.circ(c, m.x, m.y, 13); c.fill(); c.fillStyle = '#fff'; U.circ(c, m.x - 4, m.y - 4, 4); c.fill(); }
          c.restore();
          const M = Math.min(170, w * 0.28), q = M / 2400, mx = w - M - (C.touch || w < 760 ? 70 : 16), my = 58; c.save(); c.translate(mx, my); c.fillStyle = 'rgba(255,248,232,.88)'; U.rr(c, -6, -6, M + 12, 1700 * q + 12, 6); c.fill(); c.scale(q, q); line(c); c.strokeStyle = '#4c5b70'; c.lineWidth = 110; c.stroke(); if (fp) { c.fillStyle = 'rgba(223,233,255,.9)'; c.strokeStyle = '#4c5b70'; c.lineWidth = 18; U.circ(c, fp[0], fp[1], 55); c.fill(); c.stroke(); } for (const k of g.k) { if (hid(k)) continue; c.fillStyle = C.P[k.i].color; c.strokeStyle = '#fff'; c.lineWidth = 20; U.circ(c, k.x, k.y, k.i === C.me ? 85 : 62); c.fill(); c.stroke(); } c.restore();
          if (C.me >= 0) { // chronomètre sous le plan
            const k = g.k[C.me], b = R.liste(R.cle(C.cfg.map, C.cfg.items))[0], L = [k.c >= 0 ? ['Tour', R.temps(ft && fl === k.l ? ft : k.c)] : null, k.d ? ['Dernier', R.temps(k.d)] : null, k.r ? ['Ton meilleur', R.temps(k.r)] : null, b && C.cfg.speed === 1 ? ['Record', R.temps(b.t)] : null].filter(Boolean), y0 = my + 1700 * q + 22, pt = M > 130 ? 13 : 10; c.fillStyle = 'rgba(255,248,232,.88)'; if (L.length) { U.rr(c, mx - 6, y0 - 8, M + 12, L.length * (pt + 7) + 10, 6); c.fill(); } c.font = `${pt}px Bungee,sans-serif`; L.forEach(([a, t], i) => { const y = y0 + pt + i * (pt + 7) - 2; c.textAlign = 'left'; c.fillStyle = '#6b5443'; c.fillText(M > 130 ? a : a.replace('Ton meilleur', 'Toi'), mx, y); c.textAlign = 'right'; c.fillStyle = a === 'Record' ? '#d7263d' : '#2b1a10'; c.fillText(t, mx + M, y); });
          }
          if (C.me >= 0 && C.cfg.items) { const o = g.k[C.me].o; c.fillStyle = 'rgba(255,248,232,.94)'; U.rr(c, w / 2 - 95, h - (C.touch ? 290 : 112), 190, 52, 6); c.fill(); c.fillStyle = o ? '#d7263d' : '#8a7764'; c.font = '22px Bungee,sans-serif'; c.textAlign = 'center'; c.fillText(g.k[C.me].g ? 'Invisible !' : ['Aucun objet', 'Turbo', 'Huile', 'Bille', 'Voile'][o], w / 2, h - (C.touch ? 256 : 78)); }
        },
      };
    },
  });
})();
