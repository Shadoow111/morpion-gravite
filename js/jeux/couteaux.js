/* Lancer de couteaux : planter au bon moment dans une bûche qui tourne. Habillage : fête de village, gravure sur bois. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, GAP = 0.11, VOL = 0.07; // écart minimal entre deux lames (leur largeur réelle), durée du vol
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.life = P.map(() => c.lives); this.wh = 0; this.turn = this.nextTurn(-1); this.wheel(); this.begin(); }
    wheel() { this.wh++; this.a = U.rnd(0, 6.28); this.kn = []; this.ap = []; const free = () => { for (let k = 0; k < 60; k++) { const a = U.rnd(0, 6.283); if ([...this.kn, ...this.ap].every((q) => Math.abs(U.dang(q.a, a)) > 0.27)) return a; } return null; }; for (let i = 0; i < this.cfg.stuckKnives; i++) { const a = free(); if (a !== null) this.kn.push({ a, c: -1 }); } for (let i = 0; i < 3; i++) { const a = free(); if (a !== null) this.ap.push({ a }); } this.chg = 0; this.sp = 1.6; this.tg = 1.6; }
    begin() { this.n = this.cfg.knivesPerTurn; this.fl = null; this.pt = 0; this.w8 = 0; this.bt = U.rnd(0.6, 1.5); this.info = `Bûche n° ${this.wh} · ${this.n} couteau${this.n > 1 ? 'x' : ''} à planter`; }
    input(i, a) { if (a.t === 'go' && i === this.turn && !this.fl && !this.w8) { this.ev('shot'); this.land(U.num(a.a) && Math.abs(U.dang(a.a, this.a)) < 2.2 ? a.a : this.a); } }
    /** Lancer d'un bot (ou temps écoulé) : le couteau vole un instant, puis se plante là où la bûche en est. */
    go() { this.fl = { t: 0 }; this.ev('shot'); }
    step(dt) {
      this.pt += dt; this.chg -= dt; if (this.chg < 0) { this.chg = U.rnd(1.2, 3); this.tg = U.rnd(1.2, 2.9) * (Math.random() < 0.3 ? -1 : 1) * Math.sign(this.tg || 1); }
      this.sp += (this.tg - this.sp) * dt * 2; this.a = (this.a + this.sp * this.cfg.wheelSpeed * dt) % 6.28318;
      if (this.fl) { this.fl.t += dt; if (this.fl.t >= VOL) this.land(this.a); return; }
      if (this.w8 > 0) { this.w8 -= dt; if (this.w8 <= 0) this.next(); return; }
      if (this.bot(this.turn)) { if (this.pt > this.bt) { const h = U.dang(0, Math.PI / 2 - this.a - this.sp * this.cfg.wheelSpeed * VOL), d = Math.min(9, ...this.kn.map((k) => Math.abs(U.dang(k.a, h)))); if (d > GAP * [0.8, 1.15, 1.7][this.cfg.bot] || this.pt > 6) { this.go(); this.bt = U.rnd(0.5, 1.3); } } } else if (this.pt > 12) this.go();
    }
    /** ang : angle de la bûche à l'impact. Pour un joueur, c'est celui qu'il voyait à l'écran : la latence ne fausse rien. */
    land(ang) {
      const h = U.dang(0, Math.PI / 2 - ang), i = this.turn; this.fl = null; this.pt = 0;
      if (this.kn.some((k) => Math.abs(U.dang(k.a, h)) < GAP)) { this.life[i]--; this.ev('bad', 0, 0, 'clang'); if (this.life[i] <= 0) { this.P[i].out = true; this.say(`${this.P[i].name} est éliminé`); } else this.say(`${this.P[i].name} touche un couteau : une vie en moins`); this.w8 = 1.1; if (this.active().length <= (this.P.length > 1 ? 1 : 0)) this.finish(this.active().length ? `${this.P[this.active()[0]].name} gagne !` : null); return; }
      this.kn.push({ a: h, c: i }); this.sc[i]++; this.ev('tock', 0, 0, 'ok'); const n = this.ap.length; this.ap = this.ap.filter((p) => Math.abs(U.dang(p.a, h)) > 0.13); if (this.ap.length < n) { this.sc[i] += 2; this.ev('pick'); }
      if (--this.n <= 0) this.w8 = 0.7; else this.info = `Bûche n° ${this.wh} · ${this.n} couteau${this.n > 1 ? 'x' : ''} à planter`;
    }
    next() { if (this.kn.length >= 15) { this.wheel(); this.ev('boom'); this.say('Bûche pleine : on en change !'); } this.turn = this.nextTurn(this.turn); if (this.sc.some((s) => s >= 60)) return this.finish(); this.begin(); }
    drop(i) { if (i === this.turn) { this.fl = null; this.w8 = 0.3; } }
    view() { return { a: U.r2(this.a), o: { i: 0, x: 0, y: 0, a: Math.round(this.a * 1000) / 1000 }, k: this.kn.map((k) => [Math.round(k.a * 1000) / 1000, k.c]), w: this.wh, p: this.ap.map((p) => U.r2(p.a)), f: this.fl ? this.fl.t / VOL : -1, n: this.n, l: this.life }; }
  }
  GM.engine('couteaux', {
    create: (c, P) => new G(c, P), lerp: ['o'], hud: 'left', fixedOrder: true,
    keysT: 'Touche l’écran au bon moment pour lancer',
    keys: 'Clic ou {F} au bon moment pour lancer',
    theme: { bg: '#efe3c8', fg: '#2c1a10', ac: '#a4341f', panel: '#fbf4e2', font: "'IM Fell English SC',serif", gfont: 'IM+Fell+English+SC', rad: '0px' },
    client(C) {
      // Le vol et l'impact du joueur sont joués tout de suite chez lui ; l'hôte reçoit l'angle exact vu à l'impact
      let v = null, shake = 0, fly = -1, my = null; const go = () => { if (v && C.snap.tu === C.me && v.f < 0 && fly < 0 && !my && v.n > 0 && !C.snap.cd && !C.snap.ov) fly = 0; };
      const knife = (c, col) => { c.fillStyle = '#d5dade'; c.strokeStyle = '#2c1a10'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(9, 16); c.lineTo(9, 62); c.lineTo(-9, 62); c.lineTo(-9, 16); c.closePath(); c.fill(); c.stroke(); c.fillStyle = col; U.rr(c, -11, 62, 22, 48, 6); c.fill(); c.stroke(); };
      return {
        press: go, key: (k) => { if (k === 'F') go(); }, fx(e) { if (e.d === 'clang') my = null; shake = e.d === 'ok' ? 1 : e.d === 'clang' ? 3 : shake; },
        draw(c, w, h, g, dt) {
          v = g; shake *= Math.pow(0.001, dt); if (fly >= 0) { fly += dt / VOL; if (fly >= 1) { fly = -1; my = { a: U.dang(0, Math.PI / 2 - g.o.a), n: g.k.length, w: g.w, t: 1.2 }; C.send({ t: 'go', a: g.o.a }); shake = 1; } } if (my && ((my.t -= dt) < 0 || g.k.length !== my.n || g.w !== my.w || C.snap.tu !== C.me)) my = null; const K2 = my ? g.k.concat([[my.a, C.me]]) : g.k, F = fly >= 0 ? fly : g.f; c.fillStyle = '#efe3c8'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(44,26,16,.08)'; c.lineWidth = 2; for (let i = 0; i < h; i += 9) { c.beginPath(); c.moveTo(0, i); c.lineTo(w, i + Math.sin(i) * 6); c.stroke(); }
          C.fit(c, 700, 860); c.translate(350, 300 - shake * 6);
          c.fillStyle = 'rgba(44,26,16,.2)'; U.circ(c, 10, 16, 185); c.fill();
          c.save(); c.rotate(g.o.a);
          for (const [a, i] of K2) { c.save(); c.rotate(a - Math.PI / 2); c.translate(0, 142); knife(c, i < 0 ? '#6b6259' : C.P[i].color); c.restore(); }
          for (const a of g.p) { c.save(); c.rotate(a - Math.PI / 2); c.translate(0, 198); c.fillStyle = '#a4341f'; c.strokeStyle = '#2c1a10'; c.lineWidth = 3; U.circ(c, 0, 0, 20); c.fill(); c.stroke(); c.fillStyle = '#5d7a3a'; c.beginPath(); c.ellipse(6, 20, 9, 5, 0.6, 0, 7); c.fill(); c.restore(); }
          c.fillStyle = '#5b3a22'; U.circ(c, 0, 0, 180); c.fill(); c.fillStyle = '#d9a566'; U.circ(c, 0, 0, 164); c.fill(); c.strokeStyle = '#9a6a38'; c.lineWidth = 4; [140, 114, 86, 60, 34, 14].forEach((r, k) => { c.beginPath(); c.ellipse(k * 2, k, r, r * 0.95, k, 0, 7); c.stroke(); }); c.beginPath(); c.moveTo(20, 10); c.lineTo(120, 70); c.stroke(); c.restore();
          if (C.snap.tu >= 0) { const col = C.P[C.snap.tu].color; c.save(); c.translate(0, F >= 0 ? 400 - Math.min(1, F) * 258 : 400); if (g.n > 0 && !my) knife(c, col); c.restore(); for (let i = 1; i < g.n; i++) { c.save(); c.translate(-250 + i * 34, 420); c.scale(0.6, 0.6); knife(c, col); c.restore(); } }
          c.fillStyle = '#2c1a10'; c.textAlign = 'center'; c.font = '26px "IM Fell English SC",serif'; if (C.snap.tu >= 0) c.fillText(C.snap.tu === C.me ? 'À toi de lancer' : `Au tour de ${C.name(C.snap.tu)}`, 0, 545); c.font = '20px serif'; c.fillText(C.P.map((p, i) => `${p.name} ${'♥'.repeat(Math.max(0, g.l[i]))}`).slice(0, 5).join('   '), 0, -225);
        },
      };
    },
  });
})();
