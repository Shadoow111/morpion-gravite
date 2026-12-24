/* Fléchettes avec gravité et vent. Habillage : affiche de fête foraine. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U;
  const SEC = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5], R = 200, FL = 0.65;
  /** Points marqués à la position (x, y) par rapport au centre de la cible. */
  function pts(x, y) { const r = Math.hypot(x, y) / R; if (r > 1) return [0, 'Hors cible']; if (r < 0.04) return [50, 'Plein centre !']; if (r < 0.1) return [25, 'Centre']; const s = SEC[Math.floor(((Math.atan2(x, -y) / 6.28318 + 1 + 0.025) % 1) * 20)]; if (r > 0.94) return [s * 2, `Double ${s}`]; if (r > 0.56 && r < 0.63) return [s * 3, `Triple ${s}`]; return [s, `${s}`]; }
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.rd = 0; this.turn = this.nextTurn(-1); this.newWind(); this.begin(); }
    newWind() { const a = U.rnd(-1, 1); this.w = U.r1(a * 170 * this.cfg.wind); }
    begin() { this.n = 0; this.d = []; this.fl = null; this.w8 = 0; this.pt = 0; this.bt = U.rnd(1, 1.8); this.info = `Manche ${this.rd + 1}/${this.cfg.rounds} · 3 fléchettes`; }
    fall() { return 0.5 * 420 * this.cfg.gravity * FL * FL; }
    throw_(x, y, p) { const t = FL * (1.35 - 0.5 * p); this.fl = { x, y, t, T: t, tx: x + 0.5 * this.w * t * t * 2.2, ty: y + this.fall() * (t / FL) ** 2 }; this.ev('shot'); }
    input(i, a) { if (i !== this.turn || this.fl || this.w8 > 0) return; if (a.t === 'go' && U.num(a.x) && U.num(a.y) && U.num(a.p)) this.throw_(U.clamp(a.x, -330, 330), U.clamp(a.y, -330, 330), U.clamp(a.p, 0, 1)); }
    step(dt) {
      this.pt += dt;
      if (this.fl) { this.fl.t -= dt; if (this.fl.t <= 0) { const f = this.fl, [s, l] = pts(f.tx, f.ty); this.d.push({ x: U.r1(f.tx), y: U.r1(f.ty), l, s }); this.sc[this.turn] += s; this.ev(s ? 'tock' : 'bad', f.tx, f.ty); this.fl = null; this.n++; this.pt = 0; this.bt = U.rnd(0.8, 1.5); if (this.n >= 3) this.w8 = 1.8; } return; }
      if (this.w8 > 0) { this.w8 -= dt; if (this.w8 <= 0) this.next(); return; }
      if (this.bot(this.turn) ? this.pt > this.bt : this.pt > 25) { const e = [75, 42, 17][this.cfg.bot], p = 0.8, t = FL * 0.95, g = () => (Math.random() + Math.random() + Math.random() - 1.5) * e * 1.3; this.throw_(-0.5 * this.w * t * t * 2.2 + g(), -R * 0.595 * (this.cfg.bot > 1 ? 1 : 0) - this.fall() * (t / FL) ** 2 + g(), p); }
    }
    next() { const n = this.nextTurn(this.turn); if (n < 0) return this.finish(); if (n <= this.turn) { this.rd++; if (this.rd >= this.cfg.rounds) return this.finish(); this.newWind(); } this.turn = n; this.begin(); }
    drop(i) { if (i === this.turn) { this.fl = null; this.w8 = 0.5; } }
    view() { const f = this.fl; return { w: this.w, d: this.d, f: f ? { x: f.x, y: f.y, tx: f.tx, ty: f.ty, k: U.r2(1 - f.t / f.T) } : null, r: !f && !(this.w8 > 0) ? 1 : 0 }; }
  }
  GM.engine('flechettes', {
    create: (c, P) => new G(c, P), hud: 'left', fixedOrder: true, cursor: 'none', pad: [30, 60, 60, 230],
    keysT: 'Pose le doigt sur la cible et garde-le appuyé pour armer (plus c’est fort, moins le vent joue), relâche pour lancer',
    keys: 'Vise à la souris, maintiens le clic pour armer (plus c’est fort, moins le vent joue), relâche pour lancer',
    theme: { bg: '#f7d6a5', fg: '#4a1c1c', ac: '#c8322b', panel: 'rgba(255,245,224,.95)', font: "'Rye',serif", gfont: 'Rye', rad: '2px' },
    client(C) {
      let v = null, h0 = 0, t = 0;
      const my = () => v && C.snap.tu === C.me && v.r;
      const pow = () => Math.min(1, (performance.now() - h0) / 900);
      const at = () => { const [x, y] = C.world(C.mx, C.my), sw = h0 ? 5 + Math.max(0, (performance.now() - h0) / 900 - 1.4) * 14 : 5; return [x - 300 + Math.sin(t * 2.3) * sw, y - 300 + Math.cos(t * 3.1) * sw]; };
      return {
        press() { if (my()) h0 = performance.now(); },
        release() { if (h0 && my()) { const [x, y] = at(); C.send({ t: 'go', x: U.r1(x), y: U.r1(y), p: U.r2(pow()) }); } h0 = 0; },
        draw(c, w, h, g, dt) {
          v = g; t += dt; c.fillStyle = '#f7d6a5'; c.fillRect(0, 0, w, h);
          c.save(); c.translate(w / 2 + 80, h / 2); for (let i = 0; i < 24; i++) { c.fillStyle = i % 2 ? '#f7d6a5' : '#f2b866'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, w + h, i * Math.PI / 12, (i + 1) * Math.PI / 12); c.fill(); } c.restore();
          for (let x = 0, i = 0; x < w; x += 70, i++) { c.fillStyle = i % 2 ? '#fff5e0' : '#c8322b'; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 70, 0); c.lineTo(x + 70, 26); c.arc(x + 35, 26, 35, 0, Math.PI); c.fill(); }
          C.fit(c, 600, 600); c.translate(300, 300);
          c.fillStyle = 'rgba(74,28,28,.3)'; U.circ(c, 8, 12, 246); c.fill(); c.fillStyle = '#4a1c1c'; U.circ(c, 0, 0, 246); c.fill(); c.strokeStyle = '#e9b44c'; c.lineWidth = 5; U.circ(c, 0, 0, 238); c.stroke();
          const ring = (r1, r2, A, B) => { for (let i = 0; i < 20; i++) { const a = (i - 0.5) * Math.PI / 10 - Math.PI / 2; c.fillStyle = i % 2 ? A : B; c.beginPath(); c.arc(0, 0, R * r2, a, a + Math.PI / 10); c.arc(0, 0, R * r1, a + Math.PI / 10, a, true); c.fill(); } };
          ring(0.1, 1, '#fff5e0', '#2b5d63'); ring(0.94, 1, '#e9b44c', '#c8322b'); ring(0.56, 0.63, '#e9b44c', '#c8322b'); c.fillStyle = '#e9b44c'; U.circ(c, 0, 0, 20); c.fill(); c.fillStyle = '#c8322b'; U.circ(c, 0, 0, 8); c.fill();
          c.fillStyle = '#fff5e0'; c.font = '20px Rye,serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; SEC.forEach((s, i) => { const a = i * Math.PI / 10; c.fillText(s, Math.sin(a) * 219, -Math.cos(a) * 219); });
          const dart = (x, y, s) => { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(2, 4, 26, 3); c.rotate(-0.5); c.fillStyle = '#ccc'; c.fillRect(0, -1.5, 12, 3); c.fillStyle = '#333'; c.fillRect(12, -3, 18, 6); c.fillStyle = C.P[C.snap.tu].color; c.beginPath(); c.moveTo(28, 0); c.lineTo(48, -11); c.lineTo(42, 0); c.lineTo(48, 11); c.fill(); c.strokeStyle = '#4a1c1c'; c.lineWidth = 1; c.stroke(); c.restore(); };
          for (const d of g.d) { dart(d.x, d.y, 1); c.font = '17px Rye,serif'; c.lineWidth = 4; c.strokeStyle = '#4a1c1c'; c.strokeText(d.l, d.x, d.y - 30); c.fillStyle = '#fff5e0'; c.fillText(d.l, d.x, d.y - 30); }
          if (g.f) { const f = g.f, k = f.k * f.k; dart(f.x + (f.tx - f.x) * k, f.y + (f.ty - f.y) * k, 3.2 - 2.2 * f.k); }
          if (my()) { const [x, y] = at(), p = h0 ? pow() : 0; c.strokeStyle = '#4a1c1c'; c.lineWidth = 3; U.circ(c, x, y, 22); c.stroke(); c.beginPath(); c.moveTo(x - 30, y); c.lineTo(x - 10, y); c.moveTo(x + 30, y); c.lineTo(x + 10, y); c.moveTo(x, y - 30); c.lineTo(x, y - 10); c.moveTo(x, y + 30); c.lineTo(x, y + 10); c.stroke(); if (p) { c.strokeStyle = '#c8322b'; c.lineWidth = 7; c.beginPath(); c.arc(x, y, 22, -1.57, -1.57 + p * 6.283); c.stroke(); } }
          // Manche à air
          const f = g.w / 170; c.save(); c.translate(275, -250); c.strokeStyle = '#4a1c1c'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 70); c.lineTo(0, 0); c.stroke(); c.rotate(Math.sign(f || 1) > 0 ? 0 : Math.PI); c.rotate((1 - Math.min(1, Math.abs(f))) * 1.3 * (f >= 0 ? 1 : -1) + Math.sin(t * 6) * 0.06); for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#fff5e0' : '#c8322b'; c.fillRect(i * 15, -13 + i * 1.6, 15, 26 - i * 3.2); } c.restore();
          c.fillStyle = '#4a1c1c'; c.font = '17px Rye,serif'; c.fillText(`Vent ${g.w < 0 ? '←' : '→'} ${Math.round(Math.abs(g.w) / 5)}`, 262, -160);
        },
      };
    },
  });
  GM.dartPoints = pts;
})();
