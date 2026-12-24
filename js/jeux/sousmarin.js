/* Le Sous-Marin : pilote, sonar, mécanicien et torpilleur ramènent ensemble les balises perdues. Habillage : instruments d'abysses. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, K = GM.K, M = 2200, POSTES = ['Pilote', 'Sonar', 'Mécano', 'Torpilles'], TAU = 6.2832;
  class G extends GM.Base {
    constructor(c, P) {
      super(c, P); this.s = { x: M / 2, y: M / 2, a: -1.57, v: 0 }; this.hp = 100; this.eau = 0; this.fuites = []; this.torp = []; this.got = 0; this.echo = 0; this.rech = 0; this.nf = 0; this.bt = {};
      const loin = (l, d, dc) => { for (let n = 0; n < 200; n++) { const x = U.rnd(120, M - 120), y = U.rnd(120, M - 120); if (Math.hypot(x - M / 2, y - M / 2) > dc && l.every((o) => Math.hypot(x - o.x, y - o.y) > d)) return { x, y }; } return { x: 200, y: 200 }; };
      this.rocs = []; for (let n = 0; n < 34; n++) { const p = loin(this.rocs, 220, 260); this.rocs.push({ ...p, r: U.rnd(45, 85) }); }
      this.mines = []; for (let n = 0; n < c.mines; n++) this.mines.push({ ...loin(this.rocs.concat(this.mines), 140, 380), id: n });
      this.bal = loin(this.rocs, 170, 600);
      this.poste = P.map((_, i) => i % 4);
    }
    tenu(k) { return this.active().filter((i) => this.poste[i] === k); }
    avarie(d, x) { this.hp = Math.max(0, this.hp - d); this.ev('boom'); if (this.fuites.length < 8) this.fuites.push({ id: ++this.nf, x: U.int(8, 92), y: U.int(15, 85), q: 0 }); if (x) this.say(x); }
    ping(i) { if (this.echo > 0.5) return; this.echo = 4; this.ev('pop'); if (i >= 0) this.sc[i] += 1; }
    tirer(i, a) { if (this.rech > 0) return; this.rech = 1.3; this.torp.push({ x: this.s.x, y: this.s.y, a, t: 1.6, i }); this.ev('shot'); }
    reparer(i, id) { const f = this.fuites.find((x) => x.id === id); if (!f) return; f.q += 0.26; this.ev('tock'); if (f.q >= 1) { this.fuites.splice(this.fuites.indexOf(f), 1); this.sc[i] += 8; this.ev('pick'); } }
    input(i, a) {
      if (a.t === 'st' && POSTES[a.s]) this.poste[i] = a.s | 0;
      const p = this.poste[i];
      if (a.t === 'ping' && p === 1) this.ping(i);
      if (a.t === 'fix' && p === 2) this.reparer(i, a.n | 0);
      if (a.t === 'fire' && p === 3 && U.num(a.a)) this.tirer(i, a.a);
    }
    step(dt) {
      const s = this.s, reste = this.cfg.duration - this.t;
      this.info = `${Math.max(0, Math.ceil(reste))} s · balises ${this.got}/${this.cfg.goal} · coque ${Math.round(this.hp)} % · eau ${Math.round(this.eau)} %`;
      let gaz = 0, barre = 0;
      const pil = this.tenu(0); let humain = false;
      for (const i of pil) if (!this.bot(i)) { const k = this.P[i].k; humain = true; barre += (k & K.R ? 1 : 0) - (k & K.L ? 1 : 0); gaz += (k & K.U ? 1 : 0) - (k & K.D ? 1 : 0); }
      // sans pilote humain, un robot (ou le pilote automatique, très lent) tient la barre
      if (!humain) {
        let vx = this.bal.x - s.x, vy = this.bal.y - s.y; const d = Math.hypot(vx, vy) || 1; vx /= d; vy /= d;
        // pas de progrès depuis un moment : on fait un détour
        if (this.mieux === undefined || d < this.mieux - 60) { this.mieux = d; this.pat = 0; } else if ((this.pat += dt) > 7) { this.detour = { t: 3.5, a: U.rnd(0, TAU) }; this.pat = 0; this.mieux = d; }
        if (this.detour && (this.detour.t -= dt) > 0) { vx = Math.cos(this.detour.a); vy = Math.sin(this.detour.a); }
        for (const o of this.rocs.concat(this.mines.map((m) => ({ ...m, r: 30 })))) { const ex = s.x - o.x, ey = s.y - o.y, e = Math.hypot(ex, ey) || 1, marge = e - o.r; if (marge < 170) { const f = (170 - marge) / 60; vx += (ex / e) * f - (ey / e) * f * 0.6; vy += (ey / e) * f + (ex / e) * f * 0.6; } }
        const da = U.dang(s.a, Math.atan2(vy, vx)); barre = U.clamp(da * 3, -1, 1); gaz = Math.abs(da) < 1 ? (pil.length ? 1 : 0.6) : 0.3;
      }
      s.a += U.clamp(barre, -1, 1) * 1.7 * dt; s.v += (U.clamp(gaz, -0.4, 1) * 120 * (1 - this.eau / 200) - s.v) * (1 - Math.exp(-1.6 * dt));
      s.x = U.clamp(s.x + Math.cos(s.a) * s.v * dt, 30, M - 30); s.y = U.clamp(s.y + Math.sin(s.a) * s.v * dt, 30, M - 30);
      this.inv = Math.max(0, (this.inv || 0) - dt);
      for (const o of this.rocs) { const ex = s.x - o.x, ey = s.y - o.y, e = Math.hypot(ex, ey) || 1; if (e < o.r + 24) { s.x = o.x + (ex / e) * (o.r + 25); s.y = o.y + (ey / e) * (o.r + 25); if (this.inv <= 0 && Math.abs(s.v) > 45) { this.inv = 1.5; this.avarie(8, 'Choc contre un rocher !'); } s.v *= 0.4; } }
      for (const m of this.mines.slice()) if (Math.hypot(s.x - m.x, s.y - m.y) < 46) { this.mines.splice(this.mines.indexOf(m), 1); this.avarie(18, 'Une mine a explosé !'); }
      if (Math.hypot(s.x - this.bal.x, s.y - this.bal.y) < 60) { this.got++; this.ev('win'); this.say('Balise récupérée !'); this.mieux = undefined; for (const i of this.active()) this.sc[i] += 20; if (this.got >= this.cfg.goal) return this.finish('Mission réussie : toutes les balises sont à bord !'); for (let n = 0; n < 100; n++) { const x = U.rnd(150, M - 150), y = U.rnd(150, M - 150); if (Math.hypot(x - s.x, y - s.y) > 700 && this.rocs.every((o) => Math.hypot(x - o.x, y - o.y) > o.r + 80)) { this.bal = { x, y }; break; } } }
      this.rech = Math.max(0, this.rech - dt); this.echo = Math.max(0, this.echo - dt);
      for (const t of this.torp.slice()) {
        t.t -= dt; t.x += Math.cos(t.a) * 420 * dt; t.y += Math.sin(t.a) * 420 * dt;
        const m = this.mines.find((o) => Math.hypot(t.x - o.x, t.y - o.y) < 34);
        if (m) { this.mines.splice(this.mines.indexOf(m), 1); this.sc[t.i] += 10; this.ev('hit'); }
        if (m || t.t <= 0 || this.rocs.some((o) => Math.hypot(t.x - o.x, t.y - o.y) < o.r)) this.torp.splice(this.torp.indexOf(t), 1);
      }
      this.eau = U.clamp(this.eau + (this.fuites.length ? this.fuites.length * 1.1 : -4) * dt, 0, 100);
      // les robots à leur poste (et le secours automatique, plus mou, quand un poste est vide)
      const tour = (k) => { const l = this.tenu(k), bots = l.filter((i) => this.bot(i)); return l.length > bots.length ? null : bots.length ? { i: bots[0], d: [1.5, 1, 0.65][this.lvl(bots[0])] } : { i: -1, d: 2.6 }; };
      for (const k of [1, 2, 3]) {
        const q = tour(k); if (!q) continue; this.bt[k] = (this.bt[k] || 0) - dt; if (this.bt[k] > 0) continue;
        if (k === 1) { this.ping(q.i); this.bt[k] = 4 * q.d; }
        if (k === 2 && this.fuites.length) { const f = this.fuites[0]; if (q.i >= 0) this.reparer(q.i, f.id); else if ((f.q += 0.26) >= 1) this.fuites.shift(); this.bt[k] = 0.7 * q.d; }
        if (k === 3) { const m = this.mines.find((o) => Math.hypot(o.x - s.x, o.y - s.y) < 320 && Math.abs(U.dang(s.a, Math.atan2(o.y - s.y, o.x - s.x))) < 1.1); if (m && q.i >= 0) { this.tirer(q.i, Math.atan2(m.y - s.y, m.x - s.x) + U.rnd(-0.05, 0.05)); this.bt[k] = 1.4 * q.d; } }
      }
      if (this.hp <= 0 || this.eau >= 100) return this.finish('Le sous-marin a coulé…');
      if (reste <= 0) return this.finish(`Temps écoulé : ${this.got} balise(s) sur ${this.cfg.goal}`);
    }
    view(i) {
      const s = this.s, p = i >= 0 ? this.poste[i] : 1, vu = p === 1 ? (this.echo > 0 ? 1e4 : 190) : p === 3 ? 340 : p === 0 ? 210 : 0;
      const pres = (o) => Math.hypot(o.x - s.x, o.y - s.y) < vu + (o.r || 0), c = (o) => [Math.round(o.x), Math.round(o.y), Math.round(o.r || 0)];
      return { po: p, qui: this.P.map((_, j) => this.poste[j]), s: { x: U.r1(s.x), y: U.r1(s.y), a: U.r2(s.a) }, rocs: this.rocs.filter(pres).map(c), mines: this.mines.filter(pres).map(c), bal: pres(this.bal) ? c(this.bal) : null,
        cap: U.r2(Math.atan2(this.bal.y - s.y, this.bal.x - s.x)), torp: this.torp.map(c), f: this.fuites.map((f) => [f.id, f.x, f.y, U.r2(f.q)]), eau: Math.round(this.eau), hp: Math.round(this.hp), e: U.r2(this.echo), re: U.r2(this.rech) };
    }
  }
  GM.engine('sousmarin', {
    create: (c, P) => new G(c, P), hud: 'left', perPlayer: true, pads: 'UDLRF', tlabel: { F: 'Sonar' },
    keysT: 'Touche un poste pour en changer. Pilote : [Croix]. Sonar : [Sonar]. Mécano : touche les fuites. Torpilles : touche pour tirer',
    keys: '[1] à [4] : changer de poste. Pilote : {MOVE}. Sonar : {F}. Mécano : clique sur les fuites. Torpilles : clique pour tirer',
    theme: { bg: '#021b2b', fg: '#d8fff4', ac: '#2ee6a6', panel: 'rgba(3,38,54,.93)', font: "'Share Tech Mono',monospace", gfont: 'Share+Tech+Mono', rad: '8px' },
    client(C) {
      let t = 0, vue = { x: 0, y: 0, s: 1, p: 0, q: null }, onglets = [];
      const F = "'Share Tech Mono',monospace";
      return {
        key(k) { const n = /^(?:Digit|Numpad)([1-4])$/.exec(k); if (n) C.send({ t: 'st', s: n[1] - 1 }); if (k === 'F') C.send({ t: 'ping' }); },
        press(px, py) {
          const x = C.mx, y = C.my;
          for (const o of onglets) if (x >= o[0] && x <= o[0] + o[2] && y >= o[1] && y <= o[1] + o[3]) return C.send({ t: 'st', s: o[4] });
          if (vue.p === 3) C.send({ t: 'fire', a: Math.atan2(y - vue.y, x - vue.x) });
          if (vue.p === 1) C.send({ t: 'ping' });
          if (vue.p === 2 && vue.q) for (const [id, fx, fy] of vue.q.f) if (Math.hypot(x - vue.q.x - (fx / 100) * vue.q.w, y - vue.q.y - (fy / 100) * vue.q.h) < 34) return C.send({ t: 'fix', n: id });
        },
        draw(c, w, h, g, dt) {
          t += dt; c.fillStyle = '#021b2b'; c.fillRect(0, 0, w, h);
          const co = C.couche, l = co ? 178 : w > 760 ? 214 : 8, haut = co ? 100 : 62, bas = co ? 24 : C.touch ? 304 : 100, cx = (l + w) / 2, cy = haut + (h - haut - bas) / 2, R = Math.max(70, Math.min(w - l - 30, h - haut - bas - 20) / 2);
          const p = g.po; vue = { x: cx, y: cy, p, q: null };
          c.textAlign = 'center'; c.font = `18px ${F}`;
          if (p === 2) {
            const W = Math.min(w - l - 30, 640), H = Math.min(h - haut - bas - 20, 330), x = cx - W / 2, y = cy - H / 2; vue.q = { x, y, w: W, h: H, f: g.f };
            c.fillStyle = '#284b5c'; U.rr(c, x, y, W, H, H / 2); c.fill(); c.strokeStyle = '#8fb8c9'; c.lineWidth = 5; c.stroke();
            c.save(); c.clip(); c.fillStyle = 'rgba(40,150,220,.55)'; c.fillRect(x, y + H * (1 - g.eau / 100), W, H); c.restore();
            c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2; for (let k = 1; k < 6; k++) { c.beginPath(); c.moveTo(x + (W * k) / 6, y); c.lineTo(x + (W * k) / 6, y + H); c.stroke(); }
            for (const [, fx, fy, q] of g.f) { const X = x + (fx / 100) * W, Y = y + (fy / 100) * H; c.fillStyle = '#021b2b'; U.circ(c, X, Y, 15); c.fill(); c.strokeStyle = '#7fd4ff'; c.lineWidth = 3; for (let k = 0; k < 5; k++) { const a = k * 1.256 + Math.sin(t * 9 + k) * 0.2, d = 22 + ((t * 40 + k * 9) % 18); c.beginPath(); c.moveTo(X + Math.cos(a) * 12, Y + Math.sin(a) * 12); c.lineTo(X + Math.cos(a) * d, Y + Math.sin(a) * d); c.stroke(); } c.strokeStyle = '#ffd166'; c.lineWidth = 4; c.beginPath(); c.arc(X, Y, 20, -1.57, -1.57 + q * TAU); c.stroke(); }
            c.fillStyle = '#d8fff4'; c.fillText(g.f.length ? 'Clique plusieurs fois sur chaque fuite' : 'Aucune fuite. Tout est au sec.', cx, y + H + 24);
          } else {
            const portee = p === 1 ? (g.e > 0 ? 900 : 200) : p === 3 ? 340 : 210, k = R / portee; const X = (x) => cx + (x - g.s.x) * k, Y = (y) => cy + (y - g.s.y) * k;
            c.save(); U.circ(c, cx, cy, R); c.fillStyle = p === 1 ? '#053226' : '#06324a'; c.fill(); c.clip();
            c.strokeStyle = 'rgba(46,230,166,.22)'; c.lineWidth = 1; for (const q of [0.33, 0.66]) { U.circ(c, cx, cy, R * q); c.stroke(); }
            if (p === 1) { c.fillStyle = 'rgba(46,230,166,.16)'; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R, t * 2.2, t * 2.2 + 0.7); c.fill(); }
            c.strokeStyle = 'rgba(216,255,244,.35)'; c.lineWidth = 3; c.strokeRect(X(0), Y(0), M * k, M * k);
            for (const [x, y, r] of g.rocs) { c.fillStyle = p === 1 ? '#2ee6a6' : '#4b6a78'; U.circ(c, X(x), Y(y), r * k); c.fill(); }
            for (const [x, y] of g.mines) { const r = Math.max(5, 16 * k); c.strokeStyle = '#ff5d5d'; c.lineWidth = 2; for (let q = 0; q < 6; q++) { c.beginPath(); c.moveTo(X(x), Y(y)); c.lineTo(X(x) + Math.cos(q * 1.047) * r * 1.7, Y(y) + Math.sin(q * 1.047) * r * 1.7); c.stroke(); } c.fillStyle = '#c1272d'; U.circ(c, X(x), Y(y), r); c.fill(); }
            if (g.bal) { const [x, y] = g.bal; c.fillStyle = Math.floor(t * 4) % 2 ? '#ffd166' : '#ff9f1c'; U.circ(c, X(x), Y(y), Math.max(7, 22 * k)); c.fill(); }
            for (const [x, y] of g.torp) { c.fillStyle = '#fff'; U.circ(c, X(x), Y(y), 4); c.fill(); }
            c.translate(cx, cy); c.rotate(g.s.a); const z = Math.max(0.55, Math.min(1.3, k * 1.6)); c.scale(z, z); c.fillStyle = '#ffd166'; c.beginPath(); c.ellipse(0, 0, 30, 13, 0, 0, TAU); c.fill(); c.fillStyle = '#e09f3e'; c.fillRect(-38, -10, 10, 20); U.circ(c, 4, 0, 7); c.fill(); c.fillStyle = '#d8fff4'; U.circ(c, 19, 0, 4); c.fill(); c.restore();
            c.strokeStyle = '#2ee6a6'; c.lineWidth = 4; U.circ(c, cx, cy, R); c.stroke();
            if (p === 0) { c.save(); c.translate(cx + Math.cos(g.cap) * (R - 18), cy + Math.sin(g.cap) * (R - 18)); c.rotate(g.cap); c.fillStyle = '#ffd166'; c.beginPath(); c.moveTo(14, 0); c.lineTo(-8, -10); c.lineTo(-8, 10); c.fill(); c.restore(); }
            c.fillStyle = '#d8fff4'; c.fillText(p === 0 ? 'La flèche indique la balise. Demande au sonar ce qu’il voit !' : p === 1 ? (g.e > 0 ? 'Écho reçu : décris les dangers !' : 'Lance un ping') : g.re > 0 ? 'Rechargement…' : 'Clique pour tirer sur les mines', cx, co ? h - 6 : cy + R + 22, w - l - 10);
          }
          // jauges et postes
          const jy = co ? 44 : haut - 6, bw = Math.min(200, (w - l - 40) / 2); [['Coque', g.hp, '#2ee6a6'], ['Eau', g.eau, '#4cc9f0']].forEach(([n, v, col], k) => { const x = cx - bw - 8 + k * (bw + 16); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x, jy, bw, 16); c.fillStyle = col; c.fillRect(x, jy, (bw * v) / 100, 16); c.fillStyle = '#fff'; c.font = `13px ${F}`; c.fillText(`${n} ${v} %`, x + bw / 2, jy + 13); });
          const bo = Math.min(140, (w - l - 16) / 4), by = co ? 64 : h - (C.touch ? 290 : 92); onglets = POSTES.map((n, k) => [cx - bo * 2 + k * bo, by, bo - 6, 34, k]);
          for (const [x, y, ow, oh, k] of onglets) { c.fillStyle = k === p && C.me >= 0 ? '#2ee6a6' : '#033648'; U.rr(c, x, y, ow, oh, 6); c.fill(); const nb = g.qui.filter((q) => q === k).length; c.fillStyle = k === p && C.me >= 0 ? '#02251b' : '#d8fff4'; c.font = `14px ${F}`; c.fillText(`${POSTES[k]}${nb ? ` (${nb})` : ''}`, x + ow / 2, y + 22, ow - 4); if (k === 2 && g.f.length) { c.fillStyle = '#ff5d5d'; U.circ(c, x + ow - 6, y + 4, 8); c.fill(); c.fillStyle = '#fff'; c.font = `11px ${F}`; c.fillText(g.f.length, x + ow - 6, y + 8); } }
        },
      };
    },
  });
})();
