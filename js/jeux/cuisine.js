/* Cuisine en Folie : une brigade prépare les commandes à plusieurs avant la fin du service. Habillage : cantine pastel vue de dessus. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U;
  /* t tomate, s salade, p pain, v steak haché, a assiettes ; D découpe, F feu, C comptoir, L livraison, X poubelle, . sol */
  const PLAN = ['CCtCsCCpCvCCC', 'D...........C', 'D...........F', 'C..CCCCCCC..F', 'a..CCCCCCC..F', 'C...........C', 'X...........C', 'CCCDCCLLCCCCC'];
  const W = 13, H = 8, CRU = { t: 'D', s: 'D', v: 'F' };
  const PLATS = [['Salade fraîche', ['s', 't'], 20], ['Tartine tomate', ['p', 't'], 20], ['Burger', ['p', 'v'], 25], ['Burger complet', ['p', 'v', 's', 't'], 45]];
  const sol = (x, y) => PLAN[y] !== undefined && PLAN[y][x] === '.';
  const meubles = []; PLAN.forEach((l, y) => [...l].forEach((ch, x) => { if (ch !== '.') meubles.push({ x, y, ch, k: x + y * W }); }));
  const acces = (m) => [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([dx, dy]) => [m.x + dx, m.y + dy]).filter(([x, y]) => sol(x, y));
  /** Chemin le plus court vers l'une des cases voulues : la prochaine case à gagner. */
  function chemin(x, y, buts) {
    const k = (a, b) => a + b * W, B = new Set(buts.map(([a, b]) => k(a, b))), de = new Map([[k(x, y), -1]]), q = [[x, y]];
    for (let n = 0; n < q.length; n++) { const [a, b] = q[n]; if (B.has(k(a, b))) { let c = k(a, b); while (de.get(c) !== -1 && de.get(c) !== k(x, y)) c = de.get(c); return [c % W, (c / W) | 0]; } for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) { const X = a + dx, Y = b + dy; if (sol(X, Y) && !de.has(k(X, Y))) { de.set(k(X, Y), k(a, b)); q.push([X, Y]); } } }
    return null;
  }
  /* Un objet : { t: ingrédient, pret: 0|1, brule, q: avancement } ou { plat: [ingrédients] } */
  class G extends GM.Base {
    constructor(c, P) {
      super(c, P); this.on = {}; this.cmd = []; this.num = 0; this.att = 1; this.ratees = 0; this.servies = 0;
      const libres = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (sol(x, y)) libres.push([x, y]);
      this.s = P.map((p, i) => { const [x, y] = libres[Math.floor((i + 0.5) * libres.length / P.length)]; return { i, x: x + 0.5, y: y + 0.5, dx: 0, dy: 1, h: null, cd: 0, re: 0, m: null }; });
      // chaque cuistot robot a son coin de comptoir
      this.coins = U.shuffle(meubles.filter((m) => m.ch === 'C' && m.y >= 3 && m.y <= 4 && m.x > 2 && m.x < 10));
    }
    commande() { const n = U.int(0, this.t < 40 ? 2 : 3); this.cmd.push({ id: ++this.num, p: n, t: this.cfg.patience, T: this.cfg.patience }); }
    bon(plat, p) { const l = PLATS[p][1]; return plat.length === l.length && l.every((x) => plat.includes(x)); }
    utile(o) { return o && o.t && !o.brule && (o.pret || !CRU[o.t]); }
    /** Le geste unique : prendre, poser, assembler, servir ou jeter, selon ce qu'on a en main et ce qu'on vise. */
    agir(s, m) {
      if (!m) return; const h = s.h, o = this.on[m.k], ch = m.ch;
      if ('tspv'.includes(ch)) { if (!h) { s.h = { t: ch, pret: 0, q: 0 }; this.ev('pop'); } return; }
      if (ch === 'a') { if (!h) { s.h = { plat: [] }; this.ev('tock'); } else if (h.plat && !h.plat.length) s.h = null; return; }
      if (ch === 'X') { if (h) { s.h = h.plat && h.plat.length ? { plat: [] } : null; this.ev('bad'); } return; }
      if (ch === 'L') {
        if (!h || !h.plat) return; const c = this.cmd.find((x) => this.bon(h.plat, x.p)); if (!c) return this.say('Personne n’a commandé ça !');
        const pts = PLATS[c.p][2] + Math.round(10 * c.t / c.T); this.sc[s.i] += pts; this.servies++; this.cmd.splice(this.cmd.indexOf(c), 1); s.h = null; this.ev('win'); this.say(`${this.P[s.i].name} sert : ${PLATS[c.p][0]} (+${pts})`); return;
      }
      if (h && !o) { if ((ch === 'D' && !(h.t && CRU[h.t] === 'D' && !h.pret)) || (ch === 'F' && !(h.t === 'v' && !h.pret))) return; this.on[m.k] = h; s.h = null; this.ev('tick'); return; }
      if (!h && o) { s.h = o; delete this.on[m.k]; this.ev('tick'); return; }
      if (h && o && h.plat && this.utile(o) && !h.plat.includes(o.t)) { h.plat.push(o.t); delete this.on[m.k]; this.ev('pop'); return; }
      if (h && o && o.plat && this.utile(h) && !o.plat.includes(h.t)) { o.plat.push(h.t); s.h = null; this.ev('pop'); }
    }
    vise(s) { const x = s.x + s.dx * 0.6, y = s.y + s.dy * 0.6; let b = null, bd = 0.95; for (const m of meubles) { const d = Math.hypot(m.x + 0.5 - x, m.y + 0.5 - y); if (d < bd) { bd = d; b = m; } } return b; }
    input(i, a) { if (a.t === 'f') { const s = this.s[i]; if (s.cd <= 0) { s.cd = 0.18; this.agir(s, this.vise(s)); } } }
    /** Ce que le robot veut toucher maintenant. */
    idee(s) {
      const coin = this.coins[s.i % this.coins.length], o = this.on[coin.k], h = s.h, pris = this.s.filter((q) => q !== s && this.bot(q.i) && q.cmd).map((q) => q.cmd);
      if (!this.cmd.some((c) => c.id === s.cmd)) { const c = this.cmd.find((x) => !pris.includes(x.id)) || this.cmd[0]; s.cmd = c ? c.id : 0; }
      const c = this.cmd.find((x) => x.id === s.cmd), meuble = (ch) => meubles.filter((m) => m.ch === ch).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y));
      const poubelle = meuble('X')[0];
      if (!c) return null;
      const veut = PLATS[c.p][1], plat = h && h.plat ? h : o && o.plat ? o : null, manque = veut.find((x) => !(plat && plat.plat.includes(x)));
      if (plat && plat.plat.some((x) => !veut.includes(x))) return h && h.plat ? poubelle : h ? poubelle : coin;
      if (h && h.plat) return !manque ? meuble('L')[0] : o ? poubelle : coin;
      if (h) { if (h.brule || !veut.includes(h.t) || (plat && plat.plat.includes(h.t))) return poubelle; if (this.utile(h)) return o && o.plat ? coin : poubelle; return meuble(CRU[h.t]).find((m) => !this.on[m.k]) || null; }
      if (!o) return meuble('a')[0];
      if (!o.plat) return coin;
      if (!manque) return coin;
      if (CRU[manque]) { if (s.poste !== undefined) { const q = this.on[s.poste]; if (!q || q.t !== manque) s.poste = undefined; } if (s.poste !== undefined) { const m = meubles.find((z) => z.k === s.poste), q = this.on[s.poste]; return q.pret || q.brule ? m : { attendre: m }; } }
      return meuble(manque)[0];
    }
    robot(s, dt) {
      s.re -= dt;
      const but = this.idee(s); if (!but) return [0, 0];
      const m = but.attendre || but, cases = acces(m), x = Math.floor(s.x), y = Math.floor(s.y);
      const ici = cases.some(([a, b]) => a === x && b === y) && Math.hypot(s.x - x - 0.5, s.y - y - 0.5) < 0.2;
      if (ici) {
        s.dx = m.x - x; s.dy = m.y - y;
        if (!but.attendre && s.re <= 0) { const h = s.h; this.agir(s, m); if (h && !s.h && (m.ch === 'D' || m.ch === 'F')) s.poste = m.k; s.re = [1.1, 0.55, 0.22][this.cfg.bot]; }
        return [0, 0];
      }
      const n = chemin(x, y, cases); if (!n) return [0, 0];
      const dx = n[0] + 0.5 - s.x, dy = n[1] + 0.5 - s.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d * 8); return [dx / d * k, dy / d * k];
    }
    step(dt) {
      const reste = this.cfg.duration - this.t; this.info = `${Math.max(0, Math.ceil(reste))} s · ${this.servies} plats servis · ${this.ratees} ratés`;
      if (reste <= 0) return this.finish(`Fin du service : ${this.sc.reduce((a, b) => a + b, 0)} points pour la brigade !`);
      this.att -= dt; if (this.att <= 0 && this.cmd.length < 5) { this.commande(); this.att = this.cfg.rythme * U.rnd(0.8, 1.2) * (this.cmd.length < 2 ? 0.5 : 1); }
      for (const c of this.cmd.slice()) if ((c.t -= dt) <= 0) { this.cmd.splice(this.cmd.indexOf(c), 1); this.ratees++; this.ev('bad'); this.say(`Commande ratée : ${PLATS[c.p][0]}`); }
      for (const m of meubles) {
        const o = this.on[m.k]; if (!o || !o.t) continue;
        if (m.ch === 'D' && !o.pret) { o.q += dt / 2.2; if (o.q >= 1) { o.pret = 1; this.ev('tick'); } }
        if (m.ch === 'F' && !o.brule) { o.q += dt / 5; if (o.q >= 1 && !o.pret) { o.pret = 1; this.ev('pick'); } if (o.q >= 3) { o.brule = 1; this.ev('bad'); this.say('Un steak a brûlé !'); } }
      }
      for (const s of this.s) {
        if (this.P[s.i].out) continue; s.cd = Math.max(0, s.cd - dt);
        const bot = this.bot(s.i), [dx, dy] = bot ? this.robot(s, dt) : U.dir(this.P[s.i].k), v = 3.6 * dt;
        if (!bot && (dx || dy)) { s.dx = Math.sign(dx) * (Math.abs(dx) >= Math.abs(dy) ? 1 : 0); s.dy = s.dx ? 0 : Math.sign(dy); }
        const R = 0.3, libre = (x, y) => [[-R, -R], [R, -R], [-R, R], [R, R]].every(([a, b]) => sol(Math.floor(x + a), Math.floor(y + b)));
        if (bot) { s.x += dx * v; s.y += dy * v; } else { if (libre(s.x + dx * v, s.y)) s.x += dx * v; if (libre(s.x, s.y + dy * v)) s.y += dy * v; }
      }
    }
    drop(i) { const s = this.s[i]; s.h = null; }
    view() {
      return { p: this.s.map((s) => ({ i: s.i, x: U.r2(s.x), y: U.r2(s.y), dx: s.dx, dy: s.dy, h: s.h })), on: Object.entries(this.on).map(([k, o]) => [+k, o.plat ? o : { t: o.t, pret: o.pret, brule: o.brule, q: U.r2(o.q) }]), c: this.cmd.map((c) => [c.p, U.r2(c.t / c.T)]) };
    }
  }
  const COUL = { t: '#e63946', s: '#70c14a', p: '#e0a458', v: '#c9576b' };
  function aliment(c, o, x, y, r) {
    if (o.plat) { c.fillStyle = '#fff'; U.circ(c, x, y, r * 1.35); c.fill(); c.strokeStyle = '#9aa5b1'; c.lineWidth = 2; c.stroke(); o.plat.forEach((t, k) => aliment(c, { t, pret: 1 }, x + (o.plat.length > 1 ? Math.cos(k * 6.283 / o.plat.length) * r * 0.55 : 0), y + (o.plat.length > 1 ? Math.sin(k * 6.283 / o.plat.length) * r * 0.55 : 0), r * 0.62)); return; }
    const col = o.brule ? '#2b2b2b' : o.t === 'v' && o.pret ? '#7a4a2b' : COUL[o.t]; c.fillStyle = col;
    if (o.t === 'p') { U.rr(c, x - r, y - r * 0.75, r * 2, r * 1.5, r * 0.6); c.fill(); c.fillStyle = '#f6d7a0'; U.rr(c, x - r * 0.65, y - r * 0.45, r * 1.3, r * 0.9, r * 0.3); c.fill(); return; }
    if (o.pret && CRU[o.t] === 'D') { for (const [a, b] of [[-0.5, -0.3], [0.45, -0.4], [0, 0.45]]) { U.circ(c, x + a * r, y + b * r, r * 0.55); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1; c.stroke(); } return; }
    U.circ(c, x, y, r); c.fill();
    if (o.t === 't') { c.fillStyle = '#3a7d44'; c.fillRect(x - 2, y - r - 3, 4, 6); } if (o.t === 's') { c.strokeStyle = '#3f8f2f'; c.lineWidth = 1.5; for (const k of [0.35, 0.68]) { U.circ(c, x, y, r * k); c.stroke(); } }
  }
  GM.engine('cuisine', {
    create: (c, P) => new G(c, P), lerp: ['p'], jump: 2, hud: 'left', pads: 'UDLRF', pad4: true, tlabel: { F: 'Prendre / poser' },
    keys: '{MOVE} : se déplacer. {F} : prendre, poser, assembler, servir. La découpe et la cuisson se font toutes seules',
    theme: { bg: '#8ecae6', fg: '#23303d', ac: '#ffb703', panel: 'rgba(255,252,243,.95)', font: "'Fredoka',sans-serif", gfont: 'Fredoka:wght@500;700', rad: '14px' },
    client(C) {
      const S = 64;
      return {
        key(k, e) { if (!e.repeat && k === 'F') C.send({ t: 'f' }); },
        draw(c, w, h, g) {
          c.fillStyle = '#8ecae6'; c.fillRect(0, 0, w, h); C.fit(c, W * S, (H + 1.5) * S);
          g.c.forEach(([p, k], n) => { const x = n * 165; c.fillStyle = '#fffcf3'; U.rr(c, x, 0, 155, 78, 10); c.fill(); c.fillStyle = '#23303d'; c.font = '700 15px Fredoka,sans-serif'; c.textAlign = 'center'; c.fillText(PLATS[p][0], x + 77, 20); PLATS[p][1].forEach((t, j) => aliment(c, { t, pret: 1 }, x + 77 + (j - (PLATS[p][1].length - 1) / 2) * 32, 46, 11)); c.fillStyle = k > 0.5 ? '#70c14a' : k > 0.25 ? '#ffb703' : '#e63946'; c.fillRect(x + 8, 65, 139 * k, 7); });
          c.translate(0, 1.5 * S);
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { c.fillStyle = (x + y) % 2 ? '#fdf0d5' : '#f4e1bd'; c.fillRect(x * S, y * S, S, S); }
          for (const m of meubles) {
            const x = m.x * S, y = m.y * S, cx = x + S / 2, cy = y + S / 2;
            c.fillStyle = m.ch === 'L' ? '#2a9d8f' : '#b08968'; c.fillRect(x, y, S, S); c.fillStyle = m.ch === 'L' ? '#57c5b6' : '#ddb892'; U.rr(c, x + 3, y + 3, S - 6, S - 10, 8); c.fill();
            if (COUL[m.ch]) { c.fillStyle = '#7f5539'; U.rr(c, x + 8, y + 8, S - 16, S - 20, 6); c.fill(); for (const [a, b] of [[-10, -5], [10, -3], [0, 7]]) aliment(c, { t: m.ch }, cx + a, cy + b - 3, 11); }
            if (m.ch === 'a') for (const k of [6, 1, -4]) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(cx, cy + k, 22, 14, 0, 0, 7); c.fill(); c.strokeStyle = '#9aa5b1'; c.lineWidth = 2; c.stroke(); }
            if (m.ch === 'D') { c.fillStyle = '#f2cc8f'; U.rr(c, x + 9, y + 10, S - 18, S - 24, 5); c.fill(); c.fillStyle = '#adb5bd'; c.fillRect(x + S - 18, y + 12, 6, 22); c.fillStyle = '#4a4e69'; c.fillRect(x + S - 18, y + 34, 6, 14); }
            if (m.ch === 'F') { c.fillStyle = '#343a40'; U.circ(c, cx, cy - 2, 24); c.fill(); c.strokeStyle = '#ff7b2e'; c.lineWidth = 3; U.circ(c, cx, cy - 2, 17); c.stroke(); }
            if (m.ch === 'X') { c.fillStyle = '#6c757d'; U.rr(c, x + 14, y + 12, S - 28, S - 24, 6); c.fill(); c.fillStyle = '#495057'; c.fillRect(x + 10, y + 9, S - 20, 7); }
            if (m.ch === 'L') { c.fillStyle = '#fff'; c.font = '700 14px Fredoka,sans-serif'; c.textAlign = 'center'; c.fillText('SERVICE', cx, cy + 3); }
          }
          for (const [k, o] of g.on) {
            const x = (k % W) * S + S / 2, y = ((k / W) | 0) * S + S / 2 - 3; aliment(c, o, x, y, 14);
            const m = PLAN[(k / W) | 0][k % W]; if (o.t && (m === 'D' || m === 'F')) { const max = m === 'D' ? 1 : o.pret ? 3 : 1, v = Math.min(1, o.q / max); c.fillStyle = '#23303d'; c.fillRect(x - 24, y + 22, 48, 7); c.fillStyle = o.brule ? '#000' : m === 'F' && o.pret ? (v > 0.66 ? '#e63946' : '#ffb703') : '#70c14a'; c.fillRect(x - 23, y + 23, 46 * v, 5); }
          }
          for (const p of g.p) {
            const P = C.P[p.i]; if (P.out) continue; const x = p.x * S, y = p.y * S;
            c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(x, y + 16, 20, 8, 0, 0, 7); c.fill(); c.fillStyle = P.color; U.circ(c, x, y, 20); c.fill(); c.strokeStyle = p.i === C.me ? '#23303d' : 'rgba(0,0,0,.25)'; c.lineWidth = 3; c.stroke();
            c.fillStyle = '#fff'; for (const [a, b, r] of [[-9, -24, 9], [0, -28, 11], [9, -24, 9]]) { U.circ(c, x + a, y + b, r); c.fill(); } c.fillRect(x - 11, y - 24, 22, 10);
            c.fillStyle = '#23303d'; for (const s of [-6, 6]) { U.circ(c, x + s + p.dx * 7, y - 2 + p.dy * 6, 2.8); c.fill(); }
            if (p.h) aliment(c, p.h, x + p.dx * 24, y + 6 + p.dy * 20, 13);
            c.font = '700 13px Fredoka,sans-serif'; c.textAlign = 'center'; c.fillStyle = '#23303d'; c.fillText(P.name, x, y + 36);
          }
        },
      };
    },
  });
})();
