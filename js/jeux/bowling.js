/* Bowling à tour de rôle, sans limite de joueurs. Vue en perspective, habillage : salle de quartier au néon corail et menthe. */
(function () {
  'use strict';
  const { GM } = window, U = GM.U, K = GM.K, LW = 1.06, PZ = 18.3, BR = 0.11, QR = 0.06, D = 0.305;
  const SPOT = []; for (let r = 0; r < 4; r++) for (let k = 0; k <= r; k++) SPOT.push([(k - r / 2) * D, PZ + r * D * 0.87]);
  /** Score officiel : strikes et spares compris. f = liste des lancers par manche. */
  function total(f) { const all = f.flat(); let s = 0, n = 0; for (const x of f) { const a = x[0] || 0, b = x[1] || 0; if (a === 10) s += 10 + (all[n + 1] || 0) + (all[n + 2] || 0); else if (a + b === 10) s += 10 + (all[n + 2] || 0); else s += a + b; n += x.length; } return s; }
  class G extends GM.Base {
    constructor(c, P) { super(c, P); this.f = P.map(() => []); this.fr = 0; this.turn = this.nextTurn(-1); this.rack(); this.begin(); }
    rack() { this.q = SPOT.map((s, i) => ({ i, x: s[0], z: s[1], vx: 0, vz: 0, f: 0, sx: s[0], sz: s[1], a: 0 })); this.th = 0; }
    begin() { this.b = null; this.ph = 'vise'; this.pt = 0; this.bt = U.rnd(1, 2); this.info = `Manche ${this.fr + 1}/${this.cfg.frames} · lancer ${this.th + 1}`; }
    throw_(x, a, p, e) { this.b = { x: U.clamp(x, -0.45, 0.45), z: 0, vx: Math.sin(a) * (5 + p * 6), vz: Math.cos(a) * (5 + p * 6), e: e * 0.75 }; this.ph = 'roule'; this.pt = 0; this.ev('tock'); }
    input(i, a) { if (i !== this.turn || this.ph !== 'vise') return; if (a.t === 'aim' && U.num(a.x)) this.ax = [U.clamp(a.x, -0.45, 0.45), U.clamp(+a.a || 0, -0.12, 0.12)]; if (a.t === 'go' && [a.x, a.a, a.p, a.e].every(U.num)) this.throw_(a.x, U.clamp(a.a, -0.12, 0.12), U.clamp(a.p, 0, 1), U.clamp(a.e, -1, 1)); }
    step(dt) {
      this.pt += dt;
      if (this.ph === 'vise') {
        if (this.bot(this.turn)) { if (this.pt > this.bt) { const up = this.q.filter((q) => !q.f), tx = this.th ? up.reduce((s, q) => s + q.x, 0) / up.length : 0.05, er = [0.026, 0.017, 0.011][this.cfg.bot], x = U.rnd(-0.2, 0.2); this.throw_(x, Math.atan2(tx - x, PZ) + U.rnd(-er, er), U.rnd(0.55, 0.95), 0); } } else if (this.pt > 30) this.throw_(0, 0.02, 0.5, 0);
        return;
      }
      if (this.ph === 'roule') {
        const b = this.b, H = 4, h = dt / H;
        for (let n = 0; n < H; n++) {
          if (b.z < 20.5) { if (b.gut) b.x += (Math.sign(b.x) * (LW / 2 + 0.11) - b.x) * h * 9; else { b.vx += b.e * h * (b.z > 7 ? 1 : 0.15); b.x += b.vx * h; if (Math.abs(b.x) > LW / 2) { b.gut = 1; b.vx = 0; if (b.z < PZ - 0.3) this.ev('bad'); } } b.z += b.vz * h; }
          if (!b.gut) for (const q of this.q) if (!q.gone && b.z < 20) this.hit(b, q, BR + QR, 6.5, 1.5);
          for (let i = 0; i < 10; i++) { const p = this.q[i]; if (p.gone) continue; for (let j = i + 1; j < 10; j++) if (!this.q[j].gone && (p.vx || p.vz || this.q[j].vx || this.q[j].vz)) this.hit(p, this.q[j], QR * 2 + (p.f || this.q[j].f ? 0.07 : 0), 1.5, 1.5); }
          for (const q of this.q) { q.x += q.vx * h; q.z += q.vz * h; const s = Math.pow(0.22, h); q.vx *= s; q.vz *= s; if (!q.f && Math.hypot(q.x - q.sx, q.z - q.sz) > 0.045) { q.f = 1; q.a = Math.atan2(q.vx, q.vz); } }
        }
        for (const q of this.q) if (q.f && q.f < 2) q.f = Math.min(2, q.f + dt * 4);
        if (this.pt > 1 && (b.z >= 20.4 || this.pt > 7) && (this.q.every((q) => Math.hypot(q.vx, q.vz) < 0.05) || this.pt > 8)) this.count();
        return;
      }
      if (this.pt > 2.1) this.after();
    }
    hit(a, b, r, ma, mb) { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1e-6; if (d >= r) return; const nx = dx / d, nz = dz / d, o = (r - d) / (ma + mb); a.x -= nx * o * mb; a.z -= nz * o * mb; b.x += nx * o * ma; b.z += nz * o * ma; const v = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (v < 0) { const j = -1.65 * v / (1 / ma + 1 / mb); a.vx -= j / ma * nx; a.vz -= j / ma * nz; b.vx += j / mb * nx; b.vz += j / mb * nz; if (v < -0.8) this.ev('pop'); } }
    count() {
      const n = this.q.filter((q) => q.f && !q.gone).length, F = this.f[this.turn], fr = (F[this.fr] = F[this.fr] || []); fr.push(n);
      this.sc[this.turn] = total(F); const s = fr[0] + (fr[1] || 0);
      this.msg = fr[0] === 10 ? 'STRIKE !' : s === 10 ? 'SPARE !' : n ? `${n} quille${n > 1 ? 's' : ''}` : 'Rien…'; if (s === 10) this.ev('win');
      this.ph = 'bilan'; this.pt = 0;
    }
    after() {
      this.msg = ''; const fr = this.f[this.turn][this.fr];
      if (fr && fr.length === 1 && fr[0] < 10 && !this.P[this.turn].out) { this.th = 1; for (const q of this.q) if (q.f) q.gone = 1; else { q.x = q.sx; q.z = q.sz; q.vx = q.vz = 0; } return this.begin(); }
      const nx = this.nextTurn(this.turn); if (nx < 0) return this.finish(); if (nx <= this.turn) { this.fr++; if (this.fr >= this.cfg.frames) return this.finish(); } this.turn = nx; this.rack(); this.begin();
    }
    drop(i) { if (i === this.turn) { this.ph = 'bilan'; this.pt = 1.5; } }
    view() { return { ph: this.ph, b: this.b ? { x: U.r2(this.b.x), y: U.r2(this.b.z) } : null, ax: this.ax || [0, 0], q: this.q.filter((q) => !q.gone).map((q) => ({ i: q.i, x: U.r2(q.x), y: U.r2(q.z), f: U.r2(q.f), a: U.r2(q.a) })), m: this.msg || '', f: this.f[this.turn] }; }
  }
  GM.engine('bowling', {
    create: (c, P) => new G(c, P), lerp: ['q'], jump: 2, hud: 'left', fixedOrder: true, pads: 'LR',
    keysT: 'Fais glisser le doigt pour placer la boule. Puis touche et tire vers le bas : puissance et angle. [◀ ▶] : effet',
    keys: 'Souris : placer la boule. Maintiens et tire vers le bas : puissance et angle. {L}/{R} : effet',
    theme: { bg: '#10242b', fg: '#fdf3e7', ac: '#ff7a66', panel: 'rgba(12,34,40,.86)', font: "'Monoton','Fredoka',sans-serif", gfont: 'Fredoka:wght@500;700', rad: '20px' },
    client(C) {
      let d0 = null, ef = 0, v = null, x0 = 0, sent = 0, bz = 0, bx = 0;
      const my = () => v && C.snap.tu === C.me && v.ph === 'vise';
      const aim = () => ({ x: x0, a: U.clamp((d0[0] - C.mx) / 1800, -0.12, 0.12), p: U.clamp((C.my - d0[1]) / (C.H * 0.24), 0, 1), e: ef });
      return {
        press() { if (my()) d0 = [C.mx, C.my]; },
        release() { if (d0 && my()) { const s = aim(); if (s.p > 0.08) C.send(Object.assign({ t: 'go' }, s)); } d0 = null; },
        key(k) { if (k === 'L') ef = Math.max(-1, ef - 0.25); if (k === 'R') ef = Math.min(1, ef + 0.25); },
        draw(c, w, h, g, dt) {
          v = g; const hz = h * 0.27, bas = !C.touch ? 0 : w < h ? 132 : 20, f = bas ? (h * 0.73 - bas) / 0.7045 : h * 1.05, /* téléphone : la boule reste au-dessus des boutons */ cx = w / 2, cam = 1.55, back = 2.2;
          const pr = (x, y, z) => { const d = z + back, s = f / d; return [cx + x * s, hz + (cam - y) * s, s]; };
          const quad = (x1, x2, z1, z2, col, y = 0) => { const a = pr(x1, y, z1), b = pr(x2, y, z1), d = pr(x2, y, z2), e = pr(x1, y, z2); c.fillStyle = col; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.fill(); };
          c.fillStyle = '#10242b'; c.fillRect(0, 0, w, h);
          for (let k = 1; k <= 6; k++) { const a = pr(0, 0, k * 4 - 1)[2]; c.strokeStyle = k % 2 ? '#ff7a66' : '#5fe0c0'; c.globalAlpha = 0.75 - k * 0.09; c.lineWidth = Math.max(1.5, a * 0.03); U.rr(c, cx - 3.4 * a, hz - 1.6 * a, 6.8 * a, 3.2 * a, 0.5 * a); c.stroke(); } c.globalAlpha = 1;
          quad(-4, 4, -1.5, 21, '#17343d'); for (const s of [-1, 1]) { quad(s * 0.53, s * 0.78, -1.5, 20.6, '#0a171c'); quad(s * 0.78, s * 1.05, -1.5, 20.6, '#24505a'); }
          for (let i = 0; i < 8; i++) quad(-LW / 2 + i * LW / 8, -LW / 2 + (i + 1) * LW / 8, -1.5, 20.2, i % 2 ? '#e3b37b' : '#d9a566'); quad(-LW / 2, LW / 2, -0.03, 0.03, '#7a3b1d');
          for (let i = -2; i <= 2; i++) { const a = pr(i * 0.2, 0, 4.6 - Math.abs(i) * 0.35); c.fillStyle = '#7a3b1d'; c.beginPath(); c.moveTo(a[0], a[1] - a[2] * 0.06); c.lineTo(a[0] + a[2] * 0.035, a[1] + a[2] * 0.03); c.lineTo(a[0] - a[2] * 0.035, a[1] + a[2] * 0.03); c.fill(); }
          const a0 = pr(0, 0, 20.6); c.fillStyle = '#071014'; c.fillRect(cx - a0[2] * 0.75, a0[1] - a0[2] * 0.95, a0[2] * 1.5, a0[2] * 0.95);
          const it = g.q.map((q) => ({ z: q.y, q })); const col = C.P[C.snap.tu] ? C.P[C.snap.tu].color : '#fff';
          let B = null;
          if (g.b) { bx += (g.b.x - bx) * Math.min(1, dt * 20); bz += (g.b.y - bz) * Math.min(1, dt * 20); if (g.b.y < bz - 2) { bz = g.b.y; bx = g.b.x; } B = [bx, bz]; } else { if (my()) { if (!d0) x0 = U.clamp((C.mx - cx) / (f / back), -0.45, 0.45); B = [x0, 0]; const n = performance.now(); if (n - sent > 120) { sent = n; C.send({ t: 'aim', x: x0, a: d0 ? aim().a : 0 }); } } else B = [g.ax[0], 0]; bz = 0; bx = B[0]; }
          if (B[1] < 20.3) it.push({ z: B[1], b: 1 }); it.sort((p, q) => q.z - p.z);
          if (g.ph === 'vise') { const an = my() ? (d0 ? aim().a : 0) : g.ax[1]; c.strokeStyle = 'rgba(255,255,255,.7)'; c.setLineDash([10, 9]); c.lineWidth = 3; c.beginPath(); for (let z = 0.3; z < 11; z += 0.8) { const p = pr(B[0] + Math.tan(an) * z + (my() ? ef * 0.02 * Math.max(0, z - 7) ** 2 : 0), 0, z); z < 0.4 ? c.moveTo(p[0], p[1]) : c.lineTo(p[0], p[1]); } c.stroke(); c.setLineDash([]); }
          for (const o of it) {
            if (o.b) { const p = pr(B[0], BR, B[1]), r = BR * p[2]; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(p[0], p[1] + r, r, r * 0.3, 0, 0, 7); c.fill(); const gr = c.createRadialGradient(p[0] - r * 0.35, p[1] - r * 0.4, r * 0.1, p[0], p[1], r); gr.addColorStop(0, '#fff'); gr.addColorStop(0.25, col); gr.addColorStop(1, U.shade(col, -0.65)); const bo = GM.Skins.de('boules', C.P[C.snap.tu]); if (bo !== 'uni') { c.save(); c.translate(p[0], p[1]); c.rotate(B[1] * 1.6); GM.Skins.balle(c, bo, col, r); c.restore(); gr.addColorStop(0.02, 'rgba(255,255,255,.7)'); } c.globalAlpha = bo === 'uni' ? 1 : 0.32; c.fillStyle = gr; U.circ(c, p[0], p[1], r); c.fill(); c.globalAlpha = 1; c.fillStyle = 'rgba(0,0,0,.6)'; const s = B[1] * 6; for (const k of [0, 0.5, 1.1]) if (Math.cos(s + k) > 0) { U.circ(c, p[0] + Math.sin(k * 3) * r * 0.2, p[1] + Math.sin(s + k) * r * 0.6, r * 0.09); c.fill(); } continue; }
            const q = o.q, p = pr(q.x, 0, q.y), s = p[2], t = Math.max(0, q.f - 1); c.save(); c.translate(p[0], p[1] - t * s * 0.05); c.rotate(t * 1.5 * (Math.sin(q.a) >= 0 ? 1 : -1)); c.fillStyle = '#fffaf0'; c.beginPath(); c.moveTo(-0.03 * s, 0); c.bezierCurveTo(-0.085 * s, -0.12 * s, -0.055 * s, -0.2 * s, -0.025 * s, -0.26 * s); c.bezierCurveTo(-0.05 * s, -0.34 * s, -0.02 * s, -0.39 * s, 0, -0.39 * s); c.bezierCurveTo(0.02 * s, -0.39 * s, 0.05 * s, -0.34 * s, 0.025 * s, -0.26 * s); c.bezierCurveTo(0.055 * s, -0.2 * s, 0.085 * s, -0.12 * s, 0.03 * s, 0); c.fill(); c.fillStyle = '#ff7a66'; c.fillRect(-0.03 * s, -0.27 * s, 0.06 * s, 0.018 * s); c.fillStyle = '#5fe0c0'; c.fillRect(-0.034 * s, -0.24 * s, 0.068 * s, 0.014 * s); c.restore();
          }
          c.fillStyle = '#ff7a66'; U.rr(c, cx - a0[2] * 0.85, a0[1] - a0[2] * 1.5, a0[2] * 1.7, a0[2] * 0.6, 8); c.fill(); c.fillStyle = '#10242b'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${a0[2] * 0.3}px Fredoka,sans-serif`; c.fillText('PISTE 7', cx, a0[1] - a0[2] * 1.19);
          if (d0 && my()) { const s = aim(); c.fillStyle = 'rgba(0,0,0,.5)'; U.rr(c, C.mx + 26, d0[1], 18, h * 0.24, 9); c.fill(); c.fillStyle = `hsl(${150 - s.p * 140},80%,60%)`; U.rr(c, C.mx + 26, d0[1], 18, h * 0.24 * s.p, 9); c.fill(); }
          if (my()) { c.fillStyle = '#fdf3e7'; c.font = '600 17px Fredoka,sans-serif'; c.fillText(`Effet : ${ef ? (ef < 0 ? '⟲ ' : '⟳ ') + Math.abs(ef * 100) + ' %' : 'aucun'}`, cx, h - (bas > 100 ? 128 : 60)); }
          if (g.m) { c.font = `700 ${Math.min(90, w / 8)}px Fredoka,sans-serif`; c.lineWidth = 12; c.strokeStyle = '#10242b'; c.strokeText(g.m, cx, h * 0.45); c.fillStyle = '#5fe0c0'; c.fillText(g.m, cx, h * 0.45); }
          c.font = '600 18px Fredoka,sans-serif'; c.fillStyle = '#fdf3e7'; c.fillText(`${C.name(C.snap.tu)} : ` + (g.f.map((x) => (x[0] === 10 ? 'X' : x[0] + x[1] === 10 ? `${x[0]} /` : x.join(' '))).join('  |  ') || 'à lancer'), cx, bas > 100 ? 62 : 30);
        },
      };
    },
  });
  GM.bowlingTotal = total;
})();
